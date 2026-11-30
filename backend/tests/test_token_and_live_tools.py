from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from config import Settings, get_settings
from main import app


def test_post_token_mints_ephemeral_token_and_returns_live_config(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """POST /api/v1/token should mint an ephemeral token without exposing GEMINI_API_KEY."""
    from services import genai_service

    fake_client = MagicMock()
    fake_client.auth_tokens.create.return_value = SimpleNamespace(name="auth_tokens/eph-123")
    monkeypatch.setattr(genai_service, "_build_live_auth_client", lambda api_key: fake_client)

    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        gemini_api_key="super-secret-api-key",
        gemini_live_model="gemini-live-test-model",
    )
    try:
        with TestClient(app) as client:
            response = client.post("/api/v1/token")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["token"] == "auth_tokens/eph-123"
    assert body["model"] == "gemini-live-test-model"
    assert "super-secret-api-key" not in response.text
    assert "reply in the language the user last spoke" in body["system_instruction"].lower()
    tool_names = [t["name"] for t in body["tools"]]
    assert "check_reputation" in tool_names
    assert "send_guardian_alert" in tool_names


def test_live_tool_send_guardian_alert_requires_explicit_consent() -> None:
    """send_guardian_alert must block execution unless user_confirmed is True."""
    from services.live_tools_service import execute_live_tool

    denied = execute_live_tool(
        "send_guardian_alert",
        {"user_confirmed": False, "summary": "Possible scam"},
    )
    assert denied["sent"] is False
    assert "consent" in denied["reason"].lower()

    rep = execute_live_tool("check_reputation", {"query": "+919999000111"})
    assert rep["matched"] is True
    assert rep["category"] == "digital_arrest"


def test_post_live_tools_endpoint_handles_valid_and_unknown_tools() -> None:
    """POST /api/v1/live/tools should dispatch valid tools and return 400 for unknown tools."""
    with TestClient(app) as client:
        ok_resp = client.post(
            "/api/v1/live/tools",
            json={"name": "check_reputation", "args": {"query": "cbi-fine@okaxis"}},
        )
        denied_resp = client.post(
            "/api/v1/live/tools",
            json={
                "name": "send_guardian_alert",
                "args": {"user_confirmed": False, "summary": "Test"},
            },
        )
        bad_resp = client.post(
            "/api/v1/live/tools",
            json={"name": "nonexistent_tool", "args": {}},
        )

    assert ok_resp.status_code == 200
    assert ok_resp.json()["matched"] is True
    assert denied_resp.status_code == 200
    assert denied_resp.json()["sent"] is False
    assert bad_resp.status_code == 400


def test_post_live_tools_send_guardian_alert_persists_alert_when_consented() -> None:
    """Confirmed send_guardian_alert live tool should query consented guardian and persist Alert."""
    from collections.abc import AsyncGenerator
    from datetime import datetime, timezone
    from unittest.mock import AsyncMock
    from sqlalchemy.ext.asyncio import AsyncSession
    from database import get_db
    from models.guardian import Guardian

    guardian = Guardian(
        id="g-1",
        user_id="u-1",
        name="Ravi",
        phone="+919876543211",
        consent=True,
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    result = MagicMock()
    result.scalars.return_value.all.return_value = [guardian]
    mock_session.execute.return_value = result

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.post(
                "/api/v1/live/tools",
                json={
                    "name": "send_guardian_alert",
                    "args": {
                        "user_confirmed": True,
                        "user_id": "u-1",
                        "summary": "Caller asked for OTP",
                    },
                },
            )
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 200
    body = resp.json()
    assert body["sent"] is True
    assert body["wa_link"].startswith("https://wa.me/919876543211?text=")
    mock_session.add.assert_called_once()
    mock_session.commit.assert_awaited_once()
