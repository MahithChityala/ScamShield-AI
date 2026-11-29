from collections.abc import AsyncGenerator
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from main import app


def test_settings_loads_defaults_and_env(monkeypatch: pytest.MonkeyPatch) -> None:
    """Settings should load required configuration from environment variables."""
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://user:pass@localhost:5432/scamshield")
    monkeypatch.setenv("GEMINI_API_KEY", "test-api-key")
    monkeypatch.setenv("GEMINI_LIVE_MODEL", "gemini-live-test")
    monkeypatch.setenv("GEMINI_TEXT_MODEL", "gemini-text-test")

    from config import Settings

    settings = Settings(_env_file=None)
    assert settings.database_url == "postgresql+asyncpg://user:pass@localhost:5432/scamshield"
    assert settings.gemini_api_key == "test-api-key"
    assert settings.gemini_live_model == "gemini-live-test"
    assert settings.gemini_text_model == "gemini-text-test"


def test_health_endpoint_returns_200() -> None:
    """GET /health should return 200 OK when database SELECT 1 succeeds."""
    mock_session = AsyncMock(spec=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            response = client.get("/health")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
    mock_session.execute.assert_awaited_once()


def test_health_endpoint_returns_503_on_db_error() -> None:
    """GET /health should return 503 when database connectivity check fails."""
    mock_session = AsyncMock(spec=AsyncSession)
    mock_session.execute.side_effect = RuntimeError("db unavailable")

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            response = client.get("/health")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
