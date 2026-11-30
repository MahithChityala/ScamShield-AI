import asyncio
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import Settings, get_settings
from database import get_db
from models.scam_report import ScamReport
from schemas.analysis import AnalyzeResponse
from services.genai_service import analyze_content

MAX_UPLOAD_BYTES = 10 * 1024 * 1024

router = APIRouter(prefix="/api/v1", tags=["analysis"])


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_submission(
    text: str | None = Form(default=None),
    file: UploadFile | None = File(default=None),
    source: str = Form(default="check_message"),
    user_id: str | None = Form(default=None),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AnalyzeResponse:
    """Analyze text, audio, or image input and persist transcript + verdict only."""
    file_bytes: bytes | None = None
    mime_type: str | None = None

    if file is not None:
        # Read into memory for analysis only; raw audio/media is never stored.
        file_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(file_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail="Uploaded file exceeds 10 MB limit.",
            )
        mime_type = file.content_type or "application/octet-stream"

    if not text and not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide text or a file (audio or image) to analyze.",
        )

    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(
                analyze_content,
                settings=settings,
                text=text,
                file_bytes=file_bytes,
                mime_type=mime_type,
            ),
            timeout=20.0,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Analysis service unavailable: {exc}",
        ) from exc

    report_id = str(uuid.uuid4())
    report = ScamReport(
        id=report_id,
        user_id=user_id,
        source=source,
        transcript=result.transcript,
        detected_language=result.detected_language,
        risk_level=result.risk_level,
        scam_category=result.scam_category,
        indicators=result.indicators,
        confidence=result.confidence,
        spoken_summary=result.spoken_summary,
        advice_steps=result.advice_steps,
    )
    db.add(report)
    await db.commit()

    return result.model_copy(update={"report_id": report.id})


@router.get("/reports", response_model=list[AnalyzeResponse])
async def list_reports(
    user_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[AnalyzeResponse]:
    """Return past transcripts and verdicts (never raw audio), optionally filtered by user_id."""
    stmt = select(ScamReport)
    if user_id:
        stmt = stmt.where(ScamReport.user_id == user_id)
    stmt = stmt.order_by(ScamReport.created_at.desc())
    result = await db.execute(stmt)
    reports = result.scalars().all()
    return [
        AnalyzeResponse(
            transcript=r.transcript,
            detected_language=r.detected_language,
            risk_level=r.risk_level,  # type: ignore[arg-type]
            scam_category=r.scam_category,
            indicators=r.indicators,
            confidence=r.confidence,
            needs_clarification=False,
            spoken_summary=r.spoken_summary,
            advice_steps=r.advice_steps,
            report_id=r.id,
        )
        for r in reports
    ]
