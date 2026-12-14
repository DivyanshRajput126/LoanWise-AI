import os
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
AI_DIR = PROJECT_ROOT / "AI"

# Load Backend/.env if present, then project root .env
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(PROJECT_ROOT / ".env")

MODEL_PATH = Path(os.getenv("MODEL_PATH", AI_DIR / "best_performing_model.pkl"))
BEST_PARAMS_PATH = Path(os.getenv("BEST_PARAMS_PATH", AI_DIR / "best_params.json"))
DATASET_PATH = Path(os.getenv("DATASET_PATH", AI_DIR / "Dataset" / "loan_approval_dataset.csv"))
DB_PATH = Path(os.getenv("DB_PATH", BACKEND_DIR / "loanwise.db"))

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip()

SECRET_KEY = os.getenv("LOANWISE_SECRET_KEY", "loanwise-dev-secret-change-in-production")
TOKEN_TTL_SECONDS = int(os.getenv("TOKEN_TTL_SECONDS", str(60 * 60 * 24)))

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]
