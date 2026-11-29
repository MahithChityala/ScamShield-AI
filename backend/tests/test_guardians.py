from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from main import app
from models.guardian import Guardian


def test_create_guardian_defaults_consent_false() -> None:
    """POST /api/v1/guardians should create a guardian with consent defaulting to False."""
    mock_session = AsyncMock(spec=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/guardians",
                json={
                    "user_id": "user-1",
                    "name": "Ravi",
                    "phone": "+919876543211",
                    "relationship_label": "Son",
                },
            )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Ravi"
    assert body["consent"] is False
    mock_session.add.assert_called_once()
    mock_session.commit.assert_awaited_once()


def test_list_update_and_delete_guardian() -> None:
    """Guardian CRUD endpoints should list, update consent, and delete guardians."""
    guardian = Guardian(
        id="g-1",
        user_id="user-1",
        name="Ravi",
        phone="+919876543211",
        relationship_label="Son",
        consent=False,
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    list_result = MagicMock()
    list_result.scalars.return_value.all.return_value = [guardian]
    mock_session.execute.return_value = list_result
    mock_session.get.return_value = guardian

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            list_resp = client.get("/api/v1/guardians?user_id=user-1")
            patch_resp = client.patch("/api/v1/guardians/g-1", json={"consent": True})
            del_resp = client.delete("/api/v1/guardians/g-1")
    finally:
        app.dependency_overrides.clear()

    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1
    assert patch_resp.status_code == 200
    assert patch_resp.json()["consent"] is True
    assert del_resp.status_code == 204
