import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.alert import Alert
from models.guardian import Guardian
from schemas.alert import AlertCreate, AlertResponse
from services.whatsapp_service import dispatch_whatsapp_alert

router = APIRouter(prefix="/api/v1/alerts", tags=["alerts"])


@router.post("", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
async def create_alert_endpoint(
    payload: AlertCreate,
    db: AsyncSession = Depends(get_db),
) -> AlertResponse:
    """Create a guardian alert only after explicit user and guardian consent."""
    if not payload.user_confirmed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User confirmation is required before alerting a guardian.",
        )

    guardian = await db.get(Guardian, payload.guardian_id)
    if guardian is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Guardian not found.",
        )

    if guardian.user_id != payload.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Guardian does not belong to the specified user.",
        )

    if not guardian.consent:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Guardian consent flag must be enabled before sending alerts.",
        )

    delivery = dispatch_whatsapp_alert(guardian.phone, payload.message)
    alert = Alert(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        guardian_id=guardian.id,
        report_id=payload.report_id,
        channel=delivery["channel"],
        message=payload.message,
        wa_link=delivery["wa_link"],
        consent_confirmed=True,
        created_at=datetime.now(timezone.utc),
    )
    db.add(alert)
    await db.commit()
    return AlertResponse.model_validate(alert)


@router.get("", response_model=list[AlertResponse])
async def list_alerts_endpoint(
    user_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[AlertResponse]:
    """List alert history, optionally filtered by user_id."""
    stmt = select(Alert)
    if user_id:
        stmt = stmt.where(Alert.user_id == user_id)
    result = await db.execute(stmt)
    return [AlertResponse.model_validate(a) for a in result.scalars().all()]
