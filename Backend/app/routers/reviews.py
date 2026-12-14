import json
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.database import get_db, utc_now_iso
from app.routers.loans import _row_to_challenge
from app.schemas import AuditDecisionRequest, ChallengeRecordOut
from app.security import require_reviewer

router = APIRouter(prefix="/api/reviews", tags=["Fairness Reviewer"])


@router.get("/challenges", response_model=list[ChallengeRecordOut])
def list_challenged_cases(
    status_filter: Literal["all", "pending", "reviewed"] = Query("all", alias="status"),
    _reviewer: dict = Depends(require_reviewer),
):
    where_clause = ""
    if status_filter == "pending":
        where_clause = "WHERE c.status = 'pending'"
    elif status_filter == "reviewed":
        where_clause = "WHERE c.status != 'pending'"

    with get_db() as conn:
        rows = conn.execute(
            f"""
            SELECT c.*, p.input_json, p.approved, p.probability, p.raw_probability,
                   p.shap_json, p.groq_json, p.fairness_json, p.metrics_json
            FROM challenges c
            JOIN predictions p ON p.id = c.prediction_id
            {where_clause}
            ORDER BY c.created_at DESC
            """
        ).fetchall()

    return [_row_to_challenge(r) for r in rows]


@router.post("/challenges/{case_id}/decision", response_model=ChallengeRecordOut)
def submit_reviewer_decision(
    case_id: str,
    payload: AuditDecisionRequest,
    reviewer: dict = Depends(require_reviewer),
):
    now = utc_now_iso()
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM challenges WHERE id = ?", (case_id,)).fetchone()
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Challenge case {case_id} not found.",
            )

        messages = json.loads(existing["messages_json"] or "[]")
        if not messages:
            messages = [
                {
                    "senderRole": "applicant",
                    "senderName": existing["applicant_name"],
                    "message": existing["challenge_reason"],
                    "decision": None,
                    "createdAt": existing["created_at"],
                }
            ]

        messages.append(
            {
                "senderRole": "reviewer",
                "senderName": reviewer["name"],
                "message": payload.note.strip(),
                "decision": payload.decision,
                "createdAt": now,
            }
        )

        conn.execute(
            """
            UPDATE challenges
            SET status = ?, auditor_decision = ?, auditor_note = ?,
                reviewed_by = ?, reviewed_at = ?, messages_json = ?
            WHERE id = ?
            """,
            (
                payload.decision,
                payload.decision,
                payload.note.strip(),
                reviewer["name"],
                now,
                json.dumps(messages),
                case_id,
            ),
        )

        joined = conn.execute(
            """
            SELECT c.*, p.input_json, p.approved, p.probability, p.raw_probability,
                   p.shap_json, p.groq_json, p.fairness_json, p.metrics_json
            FROM challenges c
            JOIN predictions p ON p.id = c.prediction_id
            WHERE c.id = ?
            """,
            (case_id,),
        ).fetchone()

    return _row_to_challenge(joined)


@router.get("/stats")
def get_review_stats(_reviewer: dict = Depends(require_reviewer)):
    with get_db() as conn:
        rows = conn.execute("SELECT status FROM challenges").fetchall()

    statuses = [r["status"] for r in rows]
    return {
        "total": len(statuses),
        "pending": sum(1 for s in statuses if s == "pending"),
        "overriddenApproved": sum(1 for s in statuses if s == "override_approve"),
        "upheldDecline": sum(1 for s in statuses if s == "uphold_decline"),
        "docsRequested": sum(1 for s in statuses if s == "request_docs"),
        "reviewed": sum(1 for s in statuses if s != "pending"),
    }
