from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=1)
    role: Optional[Literal["applicant", "reviewer"]] = None
    name: Optional[str] = None


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3)
    name: str = Field(..., min_length=2)
    password: str = Field(..., min_length=4)
    role: Literal["applicant", "reviewer"] = "applicant"


class UserOut(BaseModel):
    email: str
    name: str
    role: Literal["applicant", "reviewer"]


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LoanApplicationInput(BaseModel):
    # Unrestricted numeric ranges so arbitrary exact numbers (e.g. 934504) are accepted
    annualIncome: float = Field(..., ge=0)
    monthlyExpenses: float = Field(..., ge=0)
    creditScore: float = Field(..., ge=0)
    loanAmountRequested: float = Field(..., ge=0)
    loanTerm: int = Field(..., ge=1)
    existingLoans: int = Field(..., ge=0)
    outstandingDebt: float = Field(..., ge=0)
    loanPurpose: Literal["Education", "Home", "Personal", "Vehicle"] = "Personal"
    loanType: Literal["Secured", "Unsecured"] = "Unsecured"
    employmentStatus: Literal["Employed", "Self-Employed", "Unemployed"] = "Employed"
    coApplicant: Literal["Yes", "No"] = "No"
    bankAccountHistory: float = Field(4.0, ge=0)

    # Additional model columns from loan_approval_dataset.csv with safe defaults
    age: int = Field(34, ge=0)
    dependents: int = Field(0, ge=0)
    totalExistingLoanAmount: Optional[float] = Field(None, ge=0)
    loanHistory: int = Field(1, ge=0, le=1)
    interestRate: float = Field(9.5, ge=0)
    transactionFrequency: int = Field(18, ge=0)
    gender: Literal["Female", "Male"] = "Female"
    maritalStatus: Literal["Divorced", "Married", "Single"] = "Single"
    education: Literal["Graduate", "High School", "Postgraduate"] = "Graduate"
    occupationType: Literal["Business", "Freelancer", "Professional", "Salaried"] = "Salaried"
    residentialStatus: Literal["Other", "Own", "Rent"] = "Rent"
    cityTown: Literal["Rural", "Suburban", "Urban"] = "Urban"


class ShapFeatureOut(BaseModel):
    key: str
    label: str
    value: float
    detail: str
    isDemographic: bool = False


class GroqExplanationOut(BaseModel):
    headline: str
    narrative: str
    positiveSummary: str = ""
    negativeSummary: str = ""
    recommendations: list[str]
    provider: Literal["groq", "shap-fallback"]


class FairnessCheckOut(BaseModel):
    label: str
    status: str
    note: str


class LoanMetricsOut(BaseModel):
    expenseRatioPct: int
    debtToIncomePct: int
    estimatedMonthlyPayment: int
    disposableIncome: int


class PredictResponse(BaseModel):
    predictionId: str
    createdAt: str = ""
    approved: bool
    probability: int
    rawProbability: float
    borderline: bool
    baseValue: float
    modelName: str
    input: Optional[dict[str, Any]] = None
    metrics: LoanMetricsOut
    shapFeatures: list[ShapFeatureOut]
    groqExplanation: GroqExplanationOut
    fairnessChecks: list[FairnessCheckOut]


class SavedPredictionOut(PredictResponse):
    clarityFeedback: Optional[str] = None
    challengeId: Optional[str] = None
    challengeStatus: Optional[str] = None


class FeedbackRequest(BaseModel):
    rating: Literal["helpful", "unclear"]


class ChallengeCreateRequest(BaseModel):
    predictionId: str
    challengeCategory: Optional[str] = "Applicant Challenge"
    challengeReason: str = Field(..., min_length=3, max_length=2000)
    applicantInput: Optional[dict[str, Any]] = None


class ApplicantReplyRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=2000)


class AuditDecisionRequest(BaseModel):
    decision: Literal["override_approve", "uphold_decline", "request_docs"]
    note: str = Field(..., min_length=3, max_length=2000)


class ChallengeMessageOut(BaseModel):
    senderRole: Literal["applicant", "reviewer"]
    senderName: str
    message: str
    decision: Optional[str] = None
    createdAt: str


class ChallengeRecordOut(BaseModel):
    id: str
    predictionId: str
    submittedAt: str
    applicantName: str
    applicantEmail: str
    challengeCategory: str
    challengeReason: str
    applicantReply: str = ""
    applicantReplyAt: Optional[str] = None
    messages: list[ChallengeMessageOut] = []
    status: Literal["pending", "override_approve", "uphold_decline", "request_docs"]
    auditorDecision: Optional[str] = None
    auditorNote: str = ""
    reviewedBy: Optional[str] = None
    reviewedAt: Optional[str] = None
    input: dict[str, Any]
    analysis: dict[str, Any]


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    predictionId: Optional[str] = None
    currentInput: Optional[dict[str, Any]] = None
    history: list[ChatMessageIn] = []


class ChatResponse(BaseModel):
    reply: str
    provider: Literal["groq", "fallback"]
    contextUsed: dict[str, Any]
