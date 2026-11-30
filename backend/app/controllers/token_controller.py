import asyncio
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import Settings, get_settings
from database import get_db
from models.alert import Alert
from models.guardian import Guardian
from schemas.token import LiveTokenResponse
from services.genai_service import mint_ephemeral_token
from services.live_tools_service import execute_live_tool
from services.whatsapp_service import dispatch_whatsapp_alert

router = APIRouter(prefix="/api/v1", tags=["live"])


class LiveToolRequest(BaseModel):
    """Tool execution request forwarded from the browser Live session."""

    name: str
    args: dict[str, Any]


@router.post("/token", response_model=LiveTokenResponse)
async def create_live_token(
    settings: Settings = Depends(get_settings),
) -> LiveTokenResponse:
    """Mint a short-lived ephemeral token for Gemini Live WebSocket connections."""
    try:
        return await asyncio.to_thread(mint_ephemeral_token, settings=settings)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.post("/live/tools")
async def run_live_tool(
    payload: LiveToolRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Execute a live agent tool call with backend consent and DB persistence."""
    try:
        base_result = execute_live_tool(payload.name, payload.args)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    if payload.name == "send_guardian_alert" and base_result.get("sent") is True:
        try:
            user_id = payload.args.get("user_id")
            stmt = select(Guardian).where(Guardian.consent.is_(True))
            if user_id:
                stmt = stmt.where(Guardian.user_id == str(user_id))
            result = await db.execute(stmt)
            guardians = list(result.scalars().all())
            if not guardians:
                return {
                    "sent": False,
                    "reason": "No consented guardian found for this user.",
                }

            guardian = guardians[0]
            summary = str(payload.args.get("summary") or "Possible scam detected on call.")
            delivery = dispatch_whatsapp_alert(guardian.phone, f"ScamShield Alert: {summary}")
            alert = Alert(
                id=str(uuid.uuid4()),
                user_id=guardian.user_id,
                guardian_id=guardian.id,
                channel=delivery["channel"],
                message=summary,
                wa_link=delivery["wa_link"],
                consent_confirmed=True,
                created_at=datetime.now(timezone.utc),
            )
            db.add(alert)
            await db.commit()
            return {
                "sent": True,
                "guardian_name": guardian.name,
                "wa_link": delivery["wa_link"],
            }
        except Exception as exc:
            return {
                "sent": False,
                "reason": f"Could not access guardian database: {exc}",
            }

    return base_result
