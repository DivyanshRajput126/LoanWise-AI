import json
from typing import Any

import joblib
import numpy as np
import pandas as pd
import shap

from app.config import BEST_PARAMS_PATH, DATASET_PATH, MODEL_PATH
from app.schemas import LoanApplicationInput

DEMOGRAPHIC_FEATURES = {"Gender", "Age", "Marital_Status", "Dependents", "City/Town"}

FEATURE_COLUMN_ORDER = [
    "Gender",
    "Age",
    "Marital_Status",
    "Dependents",
    "Education",
    "Employment_Status",
    "Occupation_Type",
    "Residential_Status",
    "City/Town",
    "Annual_Income",
    "Monthly_Expenses",
    "Credit_Score",
    "Existing_Loans",
    "Total_Existing_Loan_Amount",
    "Outstanding_Debt",
    "Loan_History",
    "Loan_Amount_Requested",
    "Loan_Term",
    "Loan_Purpose",
    "Interest_Rate",
    "Loan_Type",
    "Co-Applicant",
    "Bank_Account_History",
    "Transaction_Frequency",
]


class LoanModelService:
    """Loads the trained sklearn pipeline and computes predictions + SHAP values."""

    def __init__(self) -> None:
        self.pipeline = None
        self.preprocessor = None
        self.classifier = None
        self.feature_names: list[str] = []
        self.explainer = None
        self.best_params: dict[str, Any] = {}
        self.model_name: str = "Not Loaded"
        self.bias_audit: dict[str, Any] = {}

    def load(self) -> None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Trained model not found at {MODEL_PATH}")

        self.pipeline = joblib.load(MODEL_PATH)
        self.preprocessor = self.pipeline.named_steps["preprocessor"]
        self.classifier = self.pipeline.named_steps["classifier"]
        self.feature_names = list(self.preprocessor.get_feature_names_out())
        self.model_name = type(self.classifier).__name__

        if self.model_name in {
            "RandomForestClassifier",
            "DecisionTreeClassifier",
            "XGBClassifier",
        }:
            self.explainer = shap.TreeExplainer(self.classifier)
        else:
            raise ValueError(f"Unsupported classifier for TreeExplainer: {self.model_name}")

        if BEST_PARAMS_PATH.exists():
            with open(BEST_PARAMS_PATH, encoding="utf-8") as f:
                self.best_params = json.load(f)

        self.bias_audit = self.compute_bias_audit()

    def compute_bias_audit(self) -> dict[str, Any]:
        """Measure actual demographic parity and demographic SHAP share on dataset sample."""
        if not DATASET_PATH.exists() or self.pipeline is None or self.explainer is None:
            return {
                "available": False,
                "verdict": "Dataset Unavailable",
                "summary": "Dataset not found to compute empirical bias metrics.",
                "groups": [],
            }

        df = pd.read_csv(DATASET_PATH)
        sample = df.sample(n=min(1000, len(df)), random_state=42).copy()
        X_sample = sample.drop(columns=["Applicant_ID", "Loan_Approval_Status", "Default_Risk"])
        sample["pred"] = self.pipeline.predict(X_sample)
        sample["prob"] = self.pipeline.predict_proba(X_sample)[:, 1]

        group_audits = []
        any_disparate_flag = False
        for col in ["Gender", "Marital_Status", "City/Town"]:
            grouped = (
                sample.groupby(col)
                .agg(
                    count=("pred", "size"),
                    approval_rate=("pred", "mean"),
                    avg_prob=("prob", "mean"),
                )
                .reset_index()
            )
            rates = grouped["approval_rate"].tolist()
            min_rate = min(rates) if rates else 0.0
            max_rate = max(rates) if rates else 1.0
            disparate_impact = round(min_rate / max_rate, 3) if max_rate > 0 else 1.0
            max_gap_pct = round((max_rate - min_rate) * 100, 1)
            passes_four_fifths = disparate_impact >= 0.80
            if not passes_four_fifths:
                any_disparate_flag = True

            group_audits.append(
                {
                    "attribute": col,
                    "disparateImpactRatio": disparate_impact,
                    "maxGapPct": max_gap_pct,
                    "passesFourFifthsRule": passes_four_fifths,
                    "subgroups": [
                        {
                            "value": str(row[col]),
                            "count": int(row["count"]),
                            "approvalRatePct": round(float(row["approval_rate"]) * 100, 1),
                            "avgProbPct": round(float(row["avg_prob"]) * 100, 1),
                        }
                        for _, row in grouped.iterrows()
                    ],
                }
            )

        # Measure SHAP share attributed to demographic vs financial attributes across 200 records
        shap_sample = X_sample.iloc[: min(200, len(X_sample))]
        Xt = self.preprocessor.transform(shap_sample)
        if hasattr(Xt, "toarray"):
            Xt = Xt.toarray()
        sv = self.explainer(Xt)
        vals = sv.values[:, :, 1] if len(sv.values.shape) == 3 else sv.values

        demo_idx = [
            i
            for i, name in enumerate(self.feature_names)
            if self._map_transformed_to_original(name) in DEMOGRAPHIC_FEATURES
        ]
        fin_idx = [i for i in range(len(self.feature_names)) if i not in demo_idx]

        mean_abs_demo = float(np.abs(vals[:, demo_idx]).sum(axis=1).mean()) if demo_idx else 0.0
        mean_abs_fin = float(np.abs(vals[:, fin_idx]).sum(axis=1).mean()) if fin_idx else 1.0
        total_shap = mean_abs_demo + mean_abs_fin
        demo_share_pct = round((mean_abs_demo / total_shap) * 100, 1) if total_shap > 0 else 0.0
        fin_share_pct = round(100.0 - demo_share_pct, 1)

        if any_disparate_flag or demo_share_pct >= 15.0:
            verdict = "Bias Detected"
            summary = (
                f"Audit detected disparate impact or elevated demographic influence "
                f"(demographic SHAP share {demo_share_pct}%). Human-in-the-Loop fairness review is strongly advised."
            )
        else:
            verdict = "Low Demographic Bias (Passes 80% Rule)"
            summary = (
                f"All audited attributes (Gender, Marital Status, City/Town) pass the 0.80 Disparate Impact "
                f"threshold on n={len(sample)} records, and financial indicators drive {fin_share_pct}% of SHAP "
                f"attribution vs {demo_share_pct}% for demographic attributes (though demographic features are still "
                f"monitored because they remain in the trained pipeline)."
            )

        return {
            "available": True,
            "sampleSize": int(len(sample)),
            "shapSampleSize": int(len(shap_sample)),
            "verdict": verdict,
            "summary": summary,
            "demographicFeaturesInModel": sorted(DEMOGRAPHIC_FEATURES),
            "demographicShapSharePct": demo_share_pct,
            "financialShapSharePct": fin_share_pct,
            "meanAbsDemographicShap": round(mean_abs_demo, 4),
            "meanAbsFinancialShap": round(mean_abs_fin, 4),
            "groups": group_audits,
        }

    def _to_dataframe(self, payload: LoanApplicationInput) -> pd.DataFrame:
        total_existing = (
            payload.totalExistingLoanAmount
            if payload.totalExistingLoanAmount is not None
            else payload.outstandingDebt
        )
        row = {
            "Gender": payload.gender,
            "Age": payload.age,
            "Marital_Status": payload.maritalStatus,
            "Dependents": payload.dependents,
            "Education": payload.education,
            "Employment_Status": payload.employmentStatus,
            "Occupation_Type": payload.occupationType,
            "Residential_Status": payload.residentialStatus,
            "City/Town": payload.cityTown,
            "Annual_Income": payload.annualIncome,
            "Monthly_Expenses": payload.monthlyExpenses,
            "Credit_Score": payload.creditScore,
            "Existing_Loans": payload.existingLoans,
            "Total_Existing_Loan_Amount": total_existing,
            "Outstanding_Debt": payload.outstandingDebt,
            "Loan_History": payload.loanHistory,
            "Loan_Amount_Requested": payload.loanAmountRequested,
            "Loan_Term": payload.loanTerm,
            "Loan_Purpose": payload.loanPurpose,
            "Interest_Rate": payload.interestRate,
            "Loan_Type": payload.loanType,
            "Co-Applicant": payload.coApplicant,
            "Bank_Account_History": payload.bankAccountHistory,
            "Transaction_Frequency": payload.transactionFrequency,
        }
        return pd.DataFrame([row], columns=FEATURE_COLUMN_ORDER)

    def _map_transformed_to_original(self, transformed_name: str) -> str:
        if transformed_name.startswith("num__"):
            return transformed_name[len("num__") :]
        if transformed_name.startswith("cat__"):
            rest = transformed_name[len("cat__") :]
            for col in FEATURE_COLUMN_ORDER:
                if rest.startswith(f"{col}_"):
                    return col
        return transformed_name

    def _format_feature_label(self, col: str, payload: LoanApplicationInput) -> str:
        mapping = {
            "Credit_Score": f"Credit Score ({int(payload.creditScore)})",
            "Annual_Income": f"Annual Income (${int(payload.annualIncome):,})",
            "Monthly_Expenses": f"Monthly Expenses (${int(payload.monthlyExpenses):,}/mo)",
            "Outstanding_Debt": f"Outstanding Debt (${int(payload.outstandingDebt):,})",
            "Loan_Amount_Requested": f"Loan Requested (${int(payload.loanAmountRequested):,})",
            "Loan_Term": f"Loan Term ({payload.loanTerm} months)",
            "Existing_Loans": f"Existing Loans ({payload.existingLoans})",
            "Total_Existing_Loan_Amount": (
                f"Existing Loan Total (${int(payload.totalExistingLoanAmount or payload.outstandingDebt):,})"
            ),
            "Loan_History": f"Loan History ({'Clean' if payload.loanHistory == 1 else 'Prior Issues'})",
            "Interest_Rate": f"Interest Rate ({payload.interestRate:.2f}%)",
            "Bank_Account_History": f"Bank History ({payload.bankAccountHistory:g} yrs)",
            "Transaction_Frequency": f"Transaction Activity ({payload.transactionFrequency}/mo)",
            "Loan_Purpose": f"Loan Purpose ({payload.loanPurpose})",
            "Loan_Type": f"Loan Type ({payload.loanType})",
            "Co-Applicant": f"Co-Applicant ({payload.coApplicant})",
            "Employment_Status": f"Employment ({payload.employmentStatus})",
            "Occupation_Type": f"Occupation ({payload.occupationType})",
            "Education": f"Education ({payload.education})",
            "Residential_Status": f"Residence ({payload.residentialStatus})",
            "City/Town": f"Location ({payload.cityTown})",
            "Gender": f"Gender ({payload.gender})",
            "Age": f"Age ({payload.age})",
            "Marital_Status": f"Marital Status ({payload.maritalStatus})",
            "Dependents": f"Dependents ({payload.dependents})",
        }
        return mapping.get(col, col.replace("_", " "))

    def _describe_contribution(self, col: str, shap_val: float) -> str:
        abs_val = abs(shap_val)
        if abs_val >= 0.12:
            strength = "Strongly"
        elif abs_val >= 0.04:
            strength = "Moderately"
        else:
            strength = "Slightly"

        if shap_val >= 0:
            action = "helped your chances of getting approved"
        else:
            action = "made it harder to approve your loan"

        if col in DEMOGRAPHIC_FEATURES:
            return f"This personal detail {strength.lower()} {action} (monitored in our fairness check)."
        return f"{strength} {action}."

    def predict_with_shap(self, payload: LoanApplicationInput) -> dict[str, Any]:
        if self.pipeline is None or self.explainer is None:
            raise RuntimeError("Model service has not been loaded.")

        df = self._to_dataframe(payload)
        raw_pred = int(self.pipeline.predict(df)[0])
        raw_prob = float(self.pipeline.predict_proba(df)[0, 1])
        probability_pct = int(round(raw_prob * 100))
        approved = raw_pred == 1

        transformed = self.preprocessor.transform(df)
        if hasattr(transformed, "toarray"):
            transformed = transformed.toarray()

        shap_exp = self.explainer(transformed)
        if len(shap_exp.values.shape) == 3:
            class1_vals = shap_exp.values[0, :, 1]
            base_val = float(shap_exp.base_values[0, 1])
        else:
            class1_vals = shap_exp.values[0]
            base_val = float(shap_exp.base_values[0])

        # Group one-hot encoded SHAP values back to original 24 features (exact additive sum)
        grouped: dict[str, float] = {}
        for feat_name, val in zip(self.feature_names, class1_vals):
            orig = self._map_transformed_to_original(feat_name)
            grouped[orig] = grouped.get(orig, 0.0) + float(val)

        shap_features = []
        for col, val in grouped.items():
            rounded = round(val, 4)
            shap_features.append(
                {
                    "key": col,
                    "label": self._format_feature_label(col, payload),
                    "value": rounded,
                    "detail": self._describe_contribution(col, rounded),
                    "isDemographic": col in DEMOGRAPHIC_FEATURES,
                }
            )

        shap_features.sort(key=lambda item: abs(item["value"]), reverse=True)

        # Derived financial health metrics for display & auditor inspection
        monthly_income = payload.annualIncome / 12.0
        expense_ratio_pct = int(round((payload.monthlyExpenses / max(1.0, monthly_income)) * 100))
        debt_to_income_pct = int(round((payload.outstandingDebt / max(1.0, payload.annualIncome)) * 100))
        est_monthly_payment = int(round(payload.loanAmountRequested / max(1, payload.loanTerm)))
        disposable_income = int(round(monthly_income - payload.monthlyExpenses - est_monthly_payment))

        # Real SHAP-based fairness telemetry for the Fairness Reviewer
        demographic_abs_shap = sum(
            abs(grouped.get(col, 0.0)) for col in DEMOGRAPHIC_FEATURES
        )
        demographic_flag = demographic_abs_shap >= 0.03
        borderline = 0.42 <= raw_prob <= 0.62

        fairness_checks = [
            {
                "label": "Demographic SHAP Influence Audit",
                "status": "Review Flagged" if demographic_flag else "Low Sensitivity",
                "note": (
                    f"Combined absolute SHAP impact from demographic attributes "
                    f"(Gender, Age, Marital Status, Dependents, Location) is {demographic_abs_shap:.4f}."
                ),
            },
            {
                "label": "Borderline Confidence Check",
                "status": "Review Recommended" if borderline else "Clear Margin",
                "note": (
                    f"Approval probability ({probability_pct}%) sits inside the 42%-62% borderline band."
                    if borderline
                    else f"Approval probability ({probability_pct}%) sits outside the borderline band."
                ),
            },
            {
                "label": "Explainability & Appeal Readiness",
                "status": "Pass",
                "note": (
                    "Full additive SHAP breakdown generated; applicant can challenge if rejected."
                ),
            },
        ]

        return {
            "approved": approved,
            "probability": probability_pct,
            "rawProbability": round(raw_prob, 4),
            "borderline": borderline,
            "baseValue": round(base_val * 100, 2),
            "modelName": self.model_name,
            "metrics": {
                "expenseRatioPct": expense_ratio_pct,
                "debtToIncomePct": debt_to_income_pct,
                "estimatedMonthlyPayment": est_monthly_payment,
                "disposableIncome": disposable_income,
            },
            "shapFeatures": shap_features,
            "fairnessChecks": fairness_checks,
        }


model_service = LoanModelService()
