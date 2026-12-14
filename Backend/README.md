# LoanWise AI — FastAPI Backend

FastAPI backend serving the trained `best_performing_model.pkl` pipeline (`RandomForestClassifier` with `best_params.json`), real-time `SHAP` feature attributions, `Groq` LLM explanations, role-based authentication (`applicant` / `reviewer`), and SQLite persistence for Human-in-the-Loop rejected-loan challenges.

## Setup & Run

```powershell
cd Backend
Copy-Item .env.example .env   # optional: add GROQ_API_KEY
uvicorn app.main:app --reload --port 8000
```

Interactive API docs will be available at:
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/health`

## Default Demo Accounts

- **Applicant**: `applicant@loanwise.ai` / `demo1234`
- **Fairness Reviewer**: `reviewer@loanwise.ai` / `demo1234`

## Key Endpoints

- `POST /api/auth/login` — Sign in as `applicant` or `reviewer`
- `POST /api/auth/register` — Register a new account
- `GET /api/model/info` — Inspect loaded model & `best_params.json`
- `POST /api/loans/predict` *(Applicant only)* — Run trained ML prediction + SHAP + Groq explanation
- `POST /api/loans/challenges` *(Applicant only)* — Challenge a **rejected** loan (`400` if approved)
- `GET /api/loans/challenges/mine` *(Applicant only)* — View challenged cases & Fairness Reviewer replies
- `GET /api/reviews/challenges` *(Reviewer only)* — View all challenged cases
- `POST /api/reviews/challenges/{case_id}/decision` *(Reviewer only)* — Issue override/uphold/doc-request verdict & reply
