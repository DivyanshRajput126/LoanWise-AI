# LoanWise-AI

**Explainable and Fair AI-Powered Loan Assessment System**

LoanWise-AI is a full-stack responsible lending platform that combines a trained `scikit-learn` `RandomForestClassifier` pipeline, real-time `SHAP` (`TreeExplainer`) feature attributions, empirical demographic bias auditing, `Groq` LLM plain-English explanations (with automatic `shap-fallback`), and a **Human-in-the-Loop (HITL) Fairness Reviewer** appeals workflow backed by SQLite.

---

## Key Features

- **Real-Time Loan Scoring & SHAP Explainability**: Scores 24 applicant financial and demographic attributes using `AI/best_performing_model.pkl` and computes per-prediction `SHAP` attributions plus financial health metrics (expense ratio, debt-to-income ratio, estimated monthly payment, disposable income).
- **Plain-English Explanations & Applicant Assistant**: Translates model drivers into jargon-free narratives via the Groq API (`GROQ_MODEL`, defaulting to `openai/gpt-oss-20b`), with an automatic deterministic `shap-fallback` when `GROQ_API_KEY` is not set. Includes an interactive context-aware Applicant Chatbot (`POST /api/loans/chat`).
- **Empirical Bias Auditing**: Computes demographic parity (four-fifths disparate impact ratio across `Gender`, `Marital_Status`, and `City/Town`) and demographic vs. financial `SHAP` attribution share on a sample of `AI/Dataset/loan_approval_dataset.csv` (`GET /api/model/bias-audit`).
- **Role-Based Access Control**: PBKDF2-HMAC-SHA256 password hashing and HMAC-SHA256 bearer tokens separating **Applicant** (`/analysis`) and **Fairness Reviewer** (`/review`) workflows.
- **Human-in-the-Loop Rejection Appeals**: Applicants can challenge **rejected** predictions (`400` if already approved), exchange messages when a reviewer requests additional documents (`request_docs`), and receive final human decisions (`override_approve` or `uphold_decline`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **AI / ML** | Python, `scikit-learn==1.6.1`, `xgboost`, `shap`, `pandas`, `numpy`, `joblib`, Jupyter (`Experimentation.ipynb`) |
| **Backend** | `FastAPI`, `Uvicorn`, `Pydantic`, `SQLite` (`loanwise.db`), `groq`, `python-dotenv` |
| **Frontend** | `React 19`, `Vite 8`, `Tailwind CSS 3`, `PostCSS`, `Autoprefixer`, `ESLint 10` |

---

## Project Structure

```text
LoanWise-AI/
├── LICENSE                                  # MIT License
├── README.md                                # Project documentation (this file)
│
├── AI/                                      # Dataset, experimentation notebook & trained model artifacts
│   ├── Dataset/
│   │   └── loan_approval_dataset.csv        # Loan dataset (52,000 rows, 27 columns / 24 model features)
│   ├── Experimentation.ipynb                # Model training, tuning, evaluation & export notebook
│   ├── best_params.json                     # Tuned hyperparameters for RandomForestClassifier
│   └── best_performing_model.pkl            # Serialized sklearn Pipeline (preprocessor + classifier)
│
├── Backend/                                 # FastAPI REST API, ML inference, SHAP, Groq & SQLite
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py                        # Paths, .env loading, Groq, auth token & CORS configuration
│   │   ├── database.py                      # SQLite schema init (users, predictions, challenges) & demo user seeding
│   │   ├── main.py                          # FastAPI app, lifespan startup, CORS, /health & /api/model/* endpoints
│   │   ├── schemas.py                       # Pydantic request/response models (24 input fields, SHAP, challenges, chat)
│   │   ├── security.py                      # PBKDF2 password hashing & HMAC bearer token auth / role guards
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py                      # /api/auth/login, /api/auth/register, /api/auth/me
│   │   │   ├── loans.py                     # /api/loans/predict, predictions/mine, feedback, challenges & /chat
│   │   │   └── reviews.py                   # /api/reviews/challenges, decision submission & /stats
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── groq_service.py              # Groq plain-English explanations, applicant chatbot & fallback logic
│   │       └── model_service.py             # Sklearn pipeline loader, TreeExplainer SHAP & empirical bias audit
│   ├── .env                                 # Backend environment variables (gitignored)
│   ├── .gitignore                           # Ignores .env, loanwise.db, __pycache__, *.pyc, .pytest_cache
│   ├── README.md                            # Backend-specific setup & endpoint summary
│   ├── loanwise.db                          # SQLite database (gitignored, auto-created & seeded on startup)
│   └── requirements.txt                     # Python dependencies
│
└── Frontend/                                # React + Vite + Tailwind CSS client application
    ├── public/                              # Static icons & favicons served at root
    │   ├── apple-touch-icon.png
    │   ├── favicon-32x32.png
    │   ├── favicon.ico
    │   ├── favicon.svg
    │   └── icons.svg
    ├── src/
    │   ├── assets/                          # Bundled static assets
    │   │   ├── hero.png
    │   │   ├── react.svg
    │   │   └── vite.svg
    │   ├── components/                      # Landing sections, Applicant Chatbot & Reviewer Console
    │   │   ├── AboutSection.jsx
    │   │   ├── ApplicantChatbot.jsx         # Context-aware applicant assistant drawer/panel
    │   │   ├── FairnessAuditorConsole.jsx   # Reviewer case queue, SHAP inspector & decision controls
    │   │   ├── FaqSection.jsx
    │   │   ├── Footer.jsx
    │   │   ├── HeroSection.jsx
    │   │   ├── HowItWorksSection.jsx
    │   │   ├── Navbar.jsx
    │   │   ├── ResponsibleAISection.jsx
    │   │   └── TransparencyShowcase.jsx
    │   ├── context/
    │   │   ├── AppStateProvider.jsx         # Auth session persistence, routing & API state actions
    │   │   └── appState.js                  # AppStateContext & useAppState() hook
    │   ├── data/
    │   │   └── landingContent.js            # Landing page navigation links, sample decisions & copy
    │   ├── pages/
    │   │   ├── ApplicantAnalysisPage.jsx    # Loan application form, SHAP/Groq view, challenges & chat
    │   │   ├── LandingPage.jsx              # Public landing page composed of marketing/info sections
    │   │   ├── LoginPage.jsx                # Role-based sign-in & registration page
    │   │   └── ReviewerDashboardPage.jsx    # Fairness Reviewer portal wrapping FairnessAuditorConsole
    │   ├── services/
    │   │   └── loanAnalysisService.js       # API client, preset profiles & audit status metadata
    │   ├── App.css                          # Application-level styles
    │   ├── App.jsx                          # Client-side route & role guard controller
    │   ├── index.css                        # Tailwind CSS entry & global styles
    │   └── main.jsx                         # React root mount wrapped in AppStateProvider
    ├── .env                                 # Frontend environment variables (gitignored)
    ├── .gitignore                           # Ignores node_modules, dist, .env, editor/log files
    ├── README.md                            # Vite + React template notes
    ├── dist/                                # Production build output (gitignored, created by `npm run build`)
    ├── eslint.config.js                     # ESLint configuration
    ├── index.html                           # HTML entry point
    ├── package-lock.json                    # Locked npm dependency tree
    ├── package.json                         # Frontend scripts & dependencies
    ├── postcss.config.js                    # PostCSS configuration
    ├── tailwind.config.js                   # Tailwind CSS configuration
    └── vite.config.js                       # Vite + React Compiler configuration
```

---

## Setup & Running Locally

### Prerequisites

- **Python** 3.10+ (with `pip`)
- **Node.js** 18+ (with `npm`)

### 1. Start the Backend (`Backend/`)

```powershell
cd Backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

> On startup, `Backend/app/main.py` initializes `Backend/loanwise.db`, loads `AI/best_performing_model.pkl` and `AI/best_params.json`, computes the empirical bias audit from `AI/Dataset/loan_approval_dataset.csv`, and seeds demo accounts plus an initial rejected challenge case (`LW-2041`) if the `challenges` table is empty.

Backend URLs:
- **API Base**: `http://127.0.0.1:8000`
- **Swagger Docs**: `http://127.0.0.1:8000/docs`
- **Health Check**: `http://127.0.0.1:8000/health`

### 2. Start the Frontend (`Frontend/`)

```powershell
cd Frontend
npm install
npm run dev
```

Frontend URL:
- **Vite Dev Server**: `http://localhost:5173`

Available `Frontend/package.json` scripts:
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `Frontend/dist/`
- `npm run lint` — Run ESLint across `Frontend/`
- `npm run preview` — Preview production build locally

---

## Environment Variables

### Backend (`Backend/.env` or project root `.env`)

Defined in `Backend/app/config.py`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | `""` (empty) | Optional Groq API key; uses `shap-fallback` explanations when unset |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | Groq chat completion model identifier |
| `LOANWISE_SECRET_KEY` | `loanwise-dev-secret-change-in-production` | HMAC signing secret for bearer tokens (change in production) |
| `TOKEN_TTL_SECONDS` | `86400` | Access token lifetime in seconds (24 hours) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173` | Comma-separated allowed CORS origins |
| `MODEL_PATH` | `AI/best_performing_model.pkl` | Path to serialized `scikit-learn` pipeline |
| `BEST_PARAMS_PATH` | `AI/best_params.json` | Path to model hyperparameters JSON |
| `DATASET_PATH` | `AI/Dataset/loan_approval_dataset.csv` | Path to dataset used for empirical bias auditing |
| `DB_PATH` | `Backend/loanwise.db` | Path to SQLite database file |

### Frontend (`Frontend/.env`)

Defined in `Frontend/src/services/loanAnalysisService.js`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | Base URL for FastAPI backend requests |

---

## Demo Accounts & Frontend Routes

### Demo Credentials (Auto-Seeded in SQLite)

| Role | Email | Password | Assigned Route |
| :--- | :--- | :--- | :--- |
| **Applicant** | `applicant@loanwise.ai` | `demo1234` | `/analysis` |
| **Fairness Reviewer** | `reviewer@loanwise.ai` | `demo1234` | `/review` |

### Client Routes (`Frontend/src/App.jsx`)

- `/` — Public landing page (`LandingPage.jsx`)
- `/login` — Role-based login and registration (`LoginPage.jsx`)
- `/analysis` — Applicant loan assessment, SHAP/Groq breakdown, challenge submission & assistant chat (`ApplicantAnalysisPage.jsx`)
- `/review` — Fairness Reviewer audit console (`ReviewerDashboardPage.jsx`)

---

## API Endpoints

### System & Model Inspection (`Backend/app/main.py`)
- `GET /health` — Service health, loaded model status, and Groq configuration status
- `GET /api/model/info` — Loaded classifier name, `best_params.json`, feature count (`24`), and feature list
- `GET /api/model/bias-audit` — Empirical demographic parity (`Gender`, `Marital_Status`, `City/Town`) and demographic vs. financial SHAP share

### Authentication (`Backend/app/routers/auth.py`)
- `POST /api/auth/login` — Authenticate and receive a bearer token (`applicant` or `reviewer`)
- `POST /api/auth/register` — Register a new `applicant` or `reviewer` account
- `GET /api/auth/me` — Return the authenticated user profile

### Applicant Loans & Appeals (`Backend/app/routers/loans.py` — `applicant` role required)
- `POST /api/loans/predict` — Run ML prediction, SHAP attribution, fairness checks, and Groq/fallback explanation; persists prediction
- `GET /api/loans/predictions/mine` — List the authenticated applicant's saved predictions and linked challenge status
- `POST /api/loans/predictions/{prediction_id}/feedback` — Submit explanation clarity rating (`helpful` or `unclear`)
- `POST /api/loans/challenges` — Challenge a **rejected** loan prediction (`400` if approved, `409` if already challenged)
- `POST /api/loans/challenges/{case_id}/reply` — Reply to a Fairness Reviewer's `request_docs` inquiry
- `GET /api/loans/challenges/mine` — List the applicant's submitted challenge cases and message threads
- `POST /api/loans/chat` — Ask the LoanWise Applicant Assistant about predictions, SHAP drivers, fairness checks, or reviewer replies

### Fairness Reviewer (`Backend/app/routers/reviews.py` — `reviewer` role required)
- `GET /api/reviews/challenges?status=all|pending|reviewed` — List challenged cases filtered by status
- `POST /api/reviews/challenges/{case_id}/decision` — Submit `override_approve`, `uphold_decline`, or `request_docs` with reviewer notes
- `GET /api/reviews/stats` — Summary counts across total, pending, overridden, upheld, and document-requested cases

---

## AI Model & Dataset (`AI/`)

- **Dataset (`AI/Dataset/loan_approval_dataset.csv`)**: 52,000 records with 27 columns (`Applicant_ID`, 24 input features covering demographics, employment, credit, debt, and loan terms, plus `Default_Risk` and `Loan_Approval_Status`).
- **Trained Model (`AI/best_performing_model.pkl`)**: `scikit-learn` `Pipeline` (`preprocessor` + `RandomForestClassifier`).
- **Tuned Hyperparameters (`AI/best_params.json`)**:
  - `classifier__n_estimators`: `300`
  - `classifier__max_depth`: `8`
  - `classifier__max_features`: `"sqrt"`
  - `classifier__min_samples_split`: `10`
  - `classifier__min_samples_leaf`: `1`

---

## License

Licensed under the [MIT License](LICENSE).
