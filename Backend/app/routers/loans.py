import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db, utc_now_iso
from app.schemas import (
    ApplicantReplyRequest,
    ChallengeCreateRequest,
    ChallengeRecordOut,
    ChatRequest,
    ChatResponse,
    FeedbackRequest,
    LoanApplicationInput,
    PredictResponse,
    SavedPredictionOut,
)
from app.security import require_applicant
from app.services.groq_service import answer_applicant_query, generate_groq_explanation
from app.services.model_service import model_service

router = APIRouter(prefix="/api/loans", tags=["Applicant Loans"])


def _row_to_challenge(row) -> ChallengeRecordOut:
    keys = set(row.keys())
    raw_challenge_input = row["challenge_input_json"] if "challenge_input_json" in keys else None
    input_data = (
        json.loads(raw_challenge_input) if raw_challenge_input else json.loads(row["input_json"])
    )
    raw_messages = row["messages_json"] if "messages_json" in keys and row["messages_json"] else "[]"
    messages = json.loads(raw_messages)
    if not messages:
        messages = [
            {
                "senderRole": "applicant",
                "senderName": row["applicant_name"],
                "message": row["challenge_reason"],
                "decision": None,
                "createdAt": row["created_at"],
            }
        ]
        if row["auditor_note"]:
            messages.append(
                {
                    "senderRole": "reviewer",
                    "senderName": row["reviewed_by"] or "Fairness Reviewer",
                    "message": row["auditor_note"],
                    "decision": row["auditor_decision"],
                    "createdAt": row["reviewed_at"] or row["created_at"],
                }
            )

    analysis_data = {
        "predictionId": row["prediction_id"],
        "approved": bool(row["approved"]),
        "probability": row["probability"],
        "rawProbability": row["raw_probability"],
        "modelName": model_service.model_name,
        "metrics": json.loads(row["metrics_json"]),
        "shapFeatures": json.loads(row["shap_json"]),
        "groqExplanation": json.loads(row["groq_json"]),
        "fairnessChecks": json.loads(row["fairness_json"]),
    }
    return ChallengeRecordOut(
        id=row["id"],
        predictionId=row["prediction_id"],
        submittedAt=row["created_at"],
        applicantName=row["applicant_name"],
        applicantEmail=row["applicant_email"],
        challengeCategory=row["challenge_category"],
        challengeReason=row["challenge_reason"],
        applicantReply=row["applicant_reply"] if "applicant_reply" in keys and row["applicant_reply"] else "",
        applicantReplyAt=row["applicant_reply_at"] if "applicant_reply_at" in keys else None,
        messages=messages,
        status=row["status"],
        auditorDecision=row["auditor_decision"],
        auditorNote=row["auditor_note"],
        reviewedBy=row["reviewed_by"],
        reviewedAt=row["reviewed_at"],
        input=input_data,
        analysis=analysis_data,
    )


def _row_to_saved_prediction(row) -> SavedPredictionOut:
    raw_prob = float(row["raw_probability"])
    keys = set(row.keys())
    return SavedPredictionOut(
        predictionId=row["id"],
        createdAt=row["created_at"],
        approved=bool(row["approved"]),
        probability=row["probability"],
        rawProbability=raw_prob,
        borderline=0.42 <= raw_prob <= 0.62,
        baseValue=50.0,
        modelName=model_service.model_name,
        input=json.loads(row["input_json"]),
        metrics=json.loads(row["metrics_json"]),
        shapFeatures=json.loads(row["shap_json"]),
        groqExplanation=json.loads(row["groq_json"]),
        fairnessChecks=json.loads(row["fairness_json"]),
        clarityFeedback=row["clarity_feedback"],
        challengeId=row["challenge_id"] if "challenge_id" in keys else None,
        challengeStatus=row["challenge_status"] if "challenge_status" in keys else None,
    )


@router.post("/predict", response_model=PredictResponse)
def predict_loan(
    payload: LoanApplicationInput,
    user: dict = Depends(require_applicant),
):
    result = model_service.predict_with_shap(payload)
    groq_exp = generate_groq_explanation(
        approved=result["approved"],
        raw_probability=result["rawProbability"],
        shap_features=result["shapFeatures"],
    )

    prediction_id = f"PRED-{uuid.uuid4().hex[:8].upper()}"
    now = utc_now_iso()
    input_dict = payload.model_dump()

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO predictions (
                id, applicant_email, input_json, approved, probability, raw_probability,
                shap_json, groq_json, fairness_json, metrics_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                prediction_id,
                user["sub"],
                json.dumps(input_dict),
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

    return PredictResponse(
        predictionId=prediction_id,
        createdAt=now,
        input=input_dict,
        groqExplanation=groq_exp,
        **result,
    )


@router.get("/predictions/mine", response_model=list[SavedPredictionOut])
def get_my_predictions(user: dict = Depends(require_applicant)):
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT p.*, c.id AS challenge_id, c.status AS challenge_status
            FROM predictions p
            LEFT JOIN challenges c ON c.prediction_id = p.id
            WHERE p.applicant_email = ?
            ORDER BY p.created_at DESC
            """,
            (user["sub"],),
        ).fetchall()

    return [_row_to_saved_prediction(r) for r in rows]


@router.post("/predictions/{prediction_id}/feedback")
def submit_explanation_feedback(
    prediction_id: str,
    payload: FeedbackRequest,
    user: dict = Depends(require_applicant),
):
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, applicant_email FROM predictions WHERE id = ?",
            (prediction_id,),
        ).fetchone()

        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction not found.")
        if row["applicant_email"] != user["sub"]:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

        conn.execute(
            "UPDATE predictions SET clarity_feedback = ? WHERE id = ?",
            (payload.rating, prediction_id),
        )

    return {"predictionId": prediction_id, "rating": payload.rating}


@router.post("/challenges", response_model=ChallengeRecordOut, status_code=status.HTTP_201_CREATED)
def create_challenge(
    payload: ChallengeCreateRequest,
    user: dict = Depends(require_applicant),
):
    with get_db() as conn:
        pred_row = conn.execute(
            "SELECT * FROM predictions WHERE id = ?",
            (payload.predictionId,),
        ).fetchone()

        if not pred_row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Prediction not found.",
            )
        if pred_row["applicant_email"] != user["sub"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only challenge your own loan prediction.",
            )
        if bool(pred_row["approved"]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Approved loans cannot be challenged. Only rejected loans are eligible for Fairness Reviewer appeal.",
            )

        existing = conn.execute(
            "SELECT id FROM challenges WHERE prediction_id = ?",
            (payload.predictionId,),
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A challenge ({existing['id']}) has already been submitted for this prediction.",
            )

        count = conn.execute("SELECT COUNT(*) AS cnt FROM challenges").fetchone()["cnt"]
        case_id = f"LW-{2041 + count}"
        now = utc_now_iso()

        stored_pred_input = json.loads(pred_row["input_json"])
        challenge_input = payload.applicantInput or stored_pred_input
        category_label = (payload.challengeCategory or "Applicant Challenge").strip()
        initial_messages = [
            {
                "senderRole": "applicant",
                "senderName": user["name"],
                "message": payload.challengeReason.strip(),
                "decision": None,
                "createdAt": now,
            }
        ]

        conn.execute(
            """
            INSERT INTO challenges (
                id, prediction_id, applicant_name, applicant_email,
                challenge_category, challenge_reason, challenge_input_json,
                messages_json, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
            """,
            (
                case_id,
                payload.predictionId,
                user["name"],
                user["sub"],
                category_label,
                payload.challengeReason.strip(),
                json.dumps(challenge_input),
                json.dumps(initial_messages),
                now,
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


@router.post("/challenges/{case_id}/reply", response_model=ChallengeRecordOut)
def reply_to_document_request(
    case_id: str,
    payload: ApplicantReplyRequest,
    user: dict = Depends(require_applicant),
):
    now = utc_now_iso()
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM challenges WHERE id = ?",
            (case_id,),
        ).fetchone()

        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Challenge {case_id} not found.",
            )
        if row["applicant_email"] != user["sub"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied.",
            )
        if row["status"] != "request_docs":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "You can only reply when the Fairness Reviewer has requested more documents. "
                    "Approved or upheld rejection decisions are final."
                ),
            )

        existing_messages = json.loads(row["messages_json"] or "[]")
        if not existing_messages:
            existing_messages = [
                {
                    "senderRole": "applicant",
                    "senderName": row["applicant_name"],
                    "message": row["challenge_reason"],
                    "decision": None,
                    "createdAt": row["created_at"],
                }
            ]
            if row["auditor_note"]:
                existing_messages.append(
                    {
                        "senderRole": "reviewer",
                        "senderName": row["reviewed_by"] or "Fairness Reviewer",
                        "message": row["auditor_note"],
                        "decision": row["auditor_decision"],
                        "createdAt": row["reviewed_at"] or row["created_at"],
                    }
                )

        existing_messages.append(
            {
                "senderRole": "applicant",
                "senderName": user["name"],
                "message": payload.message.strip(),
                "decision": None,
                "createdAt": now,
            }
        )

        conn.execute(
            """
            UPDATE challenges
            SET applicant_reply = ?, applicant_reply_at = ?, messages_json = ?, status = 'pending'
            WHERE id = ?
            """,
            (payload.message.strip(), now, json.dumps(existing_messages), case_id),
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


@router.get("/challenges/mine", response_model=list[ChallengeRecordOut])
def get_my_challenges(user: dict = Depends(require_applicant)):
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT c.*, p.input_json, p.approved, p.probability, p.raw_probability,
                   p.shap_json, p.groq_json, p.fairness_json, p.metrics_json
            FROM challenges c
            JOIN predictions p ON p.id = c.prediction_id
            WHERE c.applicant_email = ?
            ORDER BY c.created_at DESC
            """,
            (user["sub"],),
        ).fetchall()

    return [_row_to_challenge(r) for r in rows]


@router.post("/chat", response_model=ChatResponse)
def chat_with_assistant(
    payload: ChatRequest,
    user: dict = Depends(require_applicant),
):
    with get_db() as conn:
        pred_rows = conn.execute(
            """
            SELECT p.*, c.id AS challenge_id, c.status AS challenge_status
            FROM predictions p
            LEFT JOIN challenges c ON c.prediction_id = p.id
            WHERE p.applicant_email = ?
            ORDER BY p.created_at DESC
            """,
            (user["sub"],),
        ).fetchall()

        challenge_rows = conn.execute(
            """
            SELECT c.*, p.input_json, p.approved, p.probability, p.raw_probability,
                   p.shap_json, p.groq_json, p.fairness_json, p.metrics_json
            FROM challenges c
            JOIN predictions p ON p.id = c.prediction_id
            WHERE c.applicant_email = ?
            ORDER BY c.created_at DESC
            """,
            (user["sub"],),
        ).fetchall()

    saved_predictions = [_row_to_saved_prediction(r).model_dump() for r in pred_rows]
    challenges = [_row_to_challenge(r).model_dump() for r in challenge_rows]

    active_prediction = None
    if payload.predictionId:
        active_prediction = next(
            (p for p in saved_predictions if p["predictionId"] == payload.predictionId),
            None,
        )
    if active_prediction is None and saved_predictions:
        active_prediction = saved_predictions[0]

    reply_text, provider = answer_applicant_query(
        message=payload.message.strip(),
        applicant_name=user["name"],
        applicant_email=user["sub"],
        active_prediction=active_prediction,
        current_input=payload.currentInput,
        saved_predictions=saved_predictions,
        challenges=challenges,
        bias_audit=model_service.bias_audit,
        history=[{"role": h.role, "content": h.content} for h in payload.history],
    )

    return ChatResponse(
        reply=reply_text,
        provider=provider,
        contextUsed={
            "activePredictionId": active_prediction["predictionId"] if active_prediction else None,
            "savedPredictionsCount": len(saved_predictions),
            "challengesCount": len(challenges),
        },
    )
