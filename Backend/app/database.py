import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

from app.config import DB_PATH
from app.security import hash_password


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    """Create SQLite tables and seed default demo users if empty."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('applicant', 'reviewer')),
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS predictions (
                id TEXT PRIMARY KEY,
                applicant_email TEXT NOT NULL,
                input_json TEXT NOT NULL,
                approved INTEGER NOT NULL,
                probability INTEGER NOT NULL,
                raw_probability REAL NOT NULL,
                shap_json TEXT NOT NULL,
                groq_json TEXT NOT NULL,
                fairness_json TEXT NOT NULL,
                metrics_json TEXT NOT NULL,
                clarity_feedback TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS challenges (
                id TEXT PRIMARY KEY,
                prediction_id TEXT NOT NULL,
                applicant_name TEXT NOT NULL,
                applicant_email TEXT NOT NULL,
                challenge_category TEXT NOT NULL DEFAULT 'Applicant Challenge',
                challenge_reason TEXT NOT NULL,
                challenge_input_json TEXT,
                applicant_reply TEXT NOT NULL DEFAULT '',
                applicant_reply_at TEXT,
                messages_json TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'pending'
                    CHECK(status IN ('pending', 'override_approve', 'uphold_decline', 'request_docs')),
                auditor_decision TEXT,
                auditor_note TEXT NOT NULL DEFAULT '',
                reviewed_by TEXT,
                reviewed_at TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY(prediction_id) REFERENCES predictions(id)
            );
            """
        )

        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(challenges)").fetchall()
        }
        if "challenge_input_json" not in cols:
            conn.execute("ALTER TABLE challenges ADD COLUMN challenge_input_json TEXT")
        if "applicant_reply" not in cols:
            conn.execute("ALTER TABLE challenges ADD COLUMN applicant_reply TEXT NOT NULL DEFAULT ''")
        if "applicant_reply_at" not in cols:
            conn.execute("ALTER TABLE challenges ADD COLUMN applicant_reply_at TEXT")
        if "messages_json" not in cols:
            conn.execute("ALTER TABLE challenges ADD COLUMN messages_json TEXT NOT NULL DEFAULT '[]'")

        demo_users = [
            ("applicant@loanwise.ai", "Alex Morgan", "demo1234", "applicant"),
            ("reviewer@loanwise.ai", "Dr. Samira Patel (Auditor)", "demo1234", "reviewer"),
        ]
        now = utc_now_iso()
        for email, name, pwd, role in demo_users:
            conn.execute(
                "INSERT OR IGNORE INTO users (email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
                (email, name, hash_password(pwd), role, now),
            )
