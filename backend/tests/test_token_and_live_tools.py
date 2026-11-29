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
