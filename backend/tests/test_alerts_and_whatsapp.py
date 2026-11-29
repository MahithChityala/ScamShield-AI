from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from main import app
from models.alert import Alert
from models.guardian import Guardian


def test_build_whatsapp_link_formats_phone_and_encodes_text() -> None:
    """whatsapp_service should format https://wa.me/<digits>?text=<url-encoded>."""
    from services.whatsapp_service import build_whatsapp_link

    link = build_whatsapp_link("+91 98765-43211", "Scam alert: Please call Amma!")
    assert link == "https://wa.me/919876543211?text=Scam%20alert%3A%20Please%20call%20Amma%21"


def test_post_alert_rejects_without_consent() -> None:
    """POST /api/v1/alerts must return 403 if user_confirmed or guardian.consent is False."""
    guardian_no_consent = Guardian(
        id="g-1",
        user_id="user-1",
        name="Ravi",
        phone="+919876543211",
        consent=False,
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    mock_session.get.return_value = guardian_no_consent

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            no_user_yes = client.post(
                "/api/v1/alerts",
                json={
                    "user_id": "user-1",
                    "guardian_id": "g-1",
                    "message": "Possible scam",
                    "user_confirmed": False,
                },
            )
            no_guardian_consent = client.post(
                "/api/v1/alerts",
                json={
                    "user_id": "user-1",
                    "guardian_id": "g-1",
                    "message": "Possible scam",
                    "user_confirmed": True,
                },
            )
    finally:
        app.dependency_overrides.clear()

    assert no_user_yes.status_code == 403
    assert no_guardian_consent.status_code == 403
    mock_session.add.assert_not_called()


def test_post_alert_rejects_mismatched_guardian_owner() -> None:
    """POST /api/v1/alerts must return 403 if guardian belongs to a different user."""
    guardian_other_user = Guardian(
        id="g-1",
        user_id="user-2",
        name="Ravi",
        phone="+919876543211",
        consent=True,
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    mock_session.get.return_value = guardian_other_user

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.post(
                "/api/v1/alerts",
                json={
                    "user_id": "user-1",
                    "guardian_id": "g-1",
                    "message": "Possible scam",
                    "user_confirmed": True,
                },
            )
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 403
    mock_session.add.assert_not_called()


def test_post_alert_logs_to_alerts_when_consented_and_lists_history() -> None:
    """Consented alerts should build wa.me link, persist Alert, and appear in GET /api/v1/alerts."""
    guardian = Guardian(
        id="g-1",
        user_id="user-1",
        name="Ravi",
        phone="+919876543211",
        consent=True,
        created_at=datetime.now(timezone.utc),
    )
    stored_alert = Alert(
        id="a-1",
        user_id="user-1",
        guardian_id="g-1",
        report_id="r-1",
        channel="whatsapp",
        message="Possible digital arrest scam",
        wa_link="https://wa.me/919876543211?text=Possible%20digital%20arrest%20scam",
        consent_confirmed=True,
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    mock_session.get.return_value = guardian
    list_result = MagicMock()
    list_result.scalars.return_value.all.return_value = [stored_alert]
    mock_session.execute.return_value = list_result

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            post_resp = client.post(
                "/api/v1/alerts",
                json={
                    "user_id": "user-1",
                    "guardian_id": "g-1",
                    "report_id": "r-1",
                    "message": "Possible digital arrest scam",
                    "user_confirmed": True,
                },
            )
            list_resp = client.get("/api/v1/alerts?user_id=user-1")
    finally:
        app.dependency_overrides.clear()

    assert post_resp.status_code == 201
    body = post_resp.json()
    assert body["wa_link"].startswith("https://wa.me/919876543211?text=")
    assert body["consent_confirmed"] is True
    mock_session.add.assert_called_once()
    mock_session.commit.assert_awaited_once()
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1
