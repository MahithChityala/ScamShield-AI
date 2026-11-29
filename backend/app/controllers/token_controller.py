import asyncio
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from config import Settings, get_settings
from schemas.token import LiveTokenResponse
from services.genai_service import mint_ephemeral_token
from services.live_tools_service import execute_live_tool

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
async def run_live_tool(payload: LiveToolRequest) -> dict[str, Any]:
    """Execute a live agent tool call with backend consent checks."""
    try:
        return execute_live_tool(payload.name, payload.args)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
