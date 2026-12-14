from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db, utc_now_iso
from app.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut
from app.security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    with get_db() as conn:
        row = conn.execute(
            "SELECT email, name, password_hash, role FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if payload.role and payload.role != row["role"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account belongs to role '{row['role']}', not '{payload.role}'.",
        )

    token = create_access_token(email=row["email"], name=row["name"], role=row["role"])
    return AuthResponse(
        access_token=token,
        user=UserOut(email=row["email"], name=row["name"], role=row["role"]),
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email = payload.email.strip().lower()
    name = payload.name.strip()
    now = utc_now_iso()

    with get_db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )
        conn.execute(
            "INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
            (email, name, hash_password(payload.password), payload.role, now),
        )

    token = create_access_token(email=email, name=name, role=payload.role)
    return AuthResponse(
        access_token=token,
        user=UserOut(email=email, name=name, role=payload.role),
    )


@router.get("/me", response_model=UserOut)
def get_me(user: dict = Depends(get_current_user)):
    return UserOut(email=user["sub"], name=user["name"], role=user["role"])
