from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from main import app
from models.user import User


def test_create_and_list_users() -> None:
    """POST and GET /api/v1/users should create and list senior user profiles."""
    stored_user = User(
        id="u-1",
        name="Lakshmi Devi",
        phone="+919876543210",
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    list_result = MagicMock()
    list_result.scalars.return_value.all.return_value = [stored_user]
    mock_session.execute.return_value = list_result

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            create_resp = client.post(
                "/api/v1/users",
                json={"name": "Lakshmi Devi", "phone": "+919876543210"},
            )
            list_resp = client.get("/api/v1/users")
    finally:
        app.dependency_overrides.clear()

    assert create_resp.status_code == 201
    assert create_resp.json()["name"] == "Lakshmi Devi"
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1


def test_patch_user_updates_profile_fields() -> None:
    """PATCH /api/v1/users/{id} should update name, phone, and preferred_language."""
    user = User(
        id="u-1",
        name="Lakshmi",
        phone="+919876543210",
        preferred_language="te-IN",
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    mock_session.get.return_value = user

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.patch(
                "/api/v1/users/u-1",
                json={"name": "Lakshmi Devi", "preferred_language": "hi-IN"},
            )
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 200
    assert resp.json()["name"] == "Lakshmi Devi"
    assert resp.json()["preferred_language"] == "hi-IN"
    mock_session.commit.assert_awaited_once()
