import json
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS, GROQ_API_KEY, GROQ_MODEL
from app.database import get_db, init_db, utc_now_iso
from app.routers import auth, loans, reviews
from app.schemas import LoanApplicationInput
from app.services.groq_service import generate_groq_explanation
from app.services.model_service import FEATURE_COLUMN_ORDER, model_service


def _seed_initial_rejected_challenge() -> None:
    """Seed one realistic rejected borderline challenge scored by the real ML model + SHAP."""
    with get_db() as conn:
        count = conn.execute("SELECT COUNT(*) AS cnt FROM challenges").fetchone()["cnt"]
        if count > 0:
            return

    sample_input = LoanApplicationInput(
        annualIncome=28500,
        monthlyExpenses=2150,
        creditScore=468,
        loanAmountRequested=16500,
        loanTerm=48,
        existingLoans=2,
        outstandingDebt=24800,
        loanPurpose="Personal",
        loanType="Unsecured",
        employmentStatus="Self-Employed",
        coApplicant="No",
        bankAccountHistory=3,
        age=32,
        dependents=1,
        totalExistingLoanAmount=24800,
        loanHistory=0,
        interestRate=13.5,
        transactionFrequency=11,
        gender="Female",
        maritalStatus="Single",
        education="Graduate",
        occupationType="Freelancer",
        residentialStatus="Rent",
        cityTown="Suburban",
    )
    result = model_service.predict_with_shap(sample_input)
    groq_exp = generate_groq_explanation(
        approved=result["approved"],
        raw_probability=result["rawProbability"],
        shap_features=result["shapFeatures"],
    )

    now = utc_now_iso()
    pred_id = "PRED-SEED2041"
    with get_db() as conn:
        conn.execute(
            """
            INSERT OR IGNORE INTO predictions (
                id, applicant_email, input_json, approved, probability, raw_probability,
                shap_json, groq_json, fairness_json, metrics_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pred_id,
                "applicant@loanwise.ai",
                sample_input.model_dump_json(),
                1 if result["approved"] else 0,
                result["probability"],
                result["rawProbability"],
                json.dumps(result["shapFeatures"]),
                json.dumps(groq_exp),
                json.dumps(result["fairnessChecks"]),
                json.dumps(result["metrics"]),
                now,
            ),
        )
        if not result["approved"]:
            initial_messages = [
                {
                    "senderRole": "applicant",
                    "senderName": "Alex Morgan",
                    "message": "I recently signed a full-time salaried contract and paid down part of my existing medical balance; requesting human fairness review.",
                    "decision": None,
                    "createdAt": now,
                }
            ]
            conn.execute(
                """
                INSERT OR IGNORE INTO challenges (
                    id, prediction_id, applicant_name, applicant_email,
                    challenge_category, challenge_reason, challenge_input_json,
                    messages_json, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
                """,
                (
                    "LW-2041",
                    pred_id,
                    "Alex Morgan",
                    "applicant@loanwise.ai",
                    "Applicant Challenge",
                    "I recently signed a full-time salaried contract and paid down part of my existing medical balance; requesting human fairness review.",
                    sample_input.model_dump_json(),
                    json.dumps(initial_messages),
                    now,
                ),
            )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    model_service.load()
    _seed_initial_rejected_challenge()
    yield


app = FastAPI(
    title="LoanWise AI API",
    description=(
        "FastAPI backend for Responsible Loan Approval Prediction using the trained ML pipeline, "
        "SHAP feature attributions, Groq explanations, and Human-in-the-Loop Fairness Reviewer workflows."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(loans.router)
app.include_router(reviews.router)


@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "modelLoaded": model_service.pipeline is not None,
        "modelName": model_service.model_name,
        "groqConfigured": bool(GROQ_API_KEY),
        "groqModel": GROQ_MODEL,
    }


@app.get("/api/model/info", tags=["System"])
def get_model_info():
    return {
        "modelName": model_service.model_name,
        "bestParams": model_service.best_params,
        "featureCount": len(FEATURE_COLUMN_ORDER),
        "features": FEATURE_COLUMN_ORDER,
        "groqConfigured": bool(GROQ_API_KEY),
        "groqModel": GROQ_MODEL,
    }


@app.get("/api/model/bias-audit", tags=["System"])
def get_model_bias_audit():
    return model_service.bias_audit
