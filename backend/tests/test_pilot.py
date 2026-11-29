from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from main import app
from models.pilot_log import PilotLog


def test_post_pilot_log_persists_telemetry() -> None:
    """POST /api/v1/pilot/logs should persist a PilotLog entry and return 201."""
    mock_session = AsyncMock(spec=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.post(
                "/api/v1/pilot/logs",
                json={
                    "user_id": "user-1",
                    "report_id": "rep-1",
                    "verdict_latency_ms": 2100,
                    "action_taken": "hung_up",
                    "alert_opened_seconds": 45,
                    "detected_language": "Tenglish",
                },
            )
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 201
    assert resp.json()["verdict_latency_ms"] == 2100
    mock_session.add.assert_called_once()
    mock_session.commit.assert_awaited_once()


def test_get_pilot_metrics_aggregates_kpis() -> None:
    """GET /api/v1/pilot/metrics should compute hang-up rate, latency, alert open time, and languages."""
    logs = [
        PilotLog(
            id="p-1",
            verdict_latency_ms=2000,
            action_taken="hung_up",
            alert_opened_seconds=40,
            detected_language="Telugu",
            created_at=datetime.now(timezone.utc),
        ),
        PilotLog(
            id="p-2",
            verdict_latency_ms=3000,
            action_taken="refused_payment",
            alert_opened_seconds=80,
            detected_language="Hindi",
            created_at=datetime.now(timezone.utc),
        ),
    ]
    mock_session = AsyncMock(spec=AsyncSession)
    result = MagicMock()
    result.scalars.return_value.all.return_value = logs
    mock_session.execute.return_value = result

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.get("/api/v1/pilot/metrics")
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 200
    metrics = resp.json()
    assert metrics["total_sessions"] == 2
    assert metrics["hangup_refusal_rate_pct"] == 100.0
    assert metrics["avg_verdict_latency_ms"] == 2500.0
    assert metrics["within_5s_pct"] == 100.0
    assert metrics["avg_alert_open_seconds"] == 60.0
    assert metrics["within_2m_pct"] == 100.0
    assert metrics["language_breakdown"] == {"Telugu": 1, "Hindi": 1}


def test_get_pilot_metrics_returns_zeros_when_empty() -> None:
    """GET /api/v1/pilot/metrics should return zeroed KPIs when pilot_logs is empty."""
    mock_session = AsyncMock(spec=AsyncSession)
    result = MagicMock()
    result.scalars.return_value.all.return_value = []
    mock_session.execute.return_value = result

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.get("/api/v1/pilot/metrics")
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 200
    assert resp.json()["total_sessions"] == 0
    assert resp.json()["language_breakdown"] == {}
