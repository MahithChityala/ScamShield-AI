from datetime import datetime

from pydantic import BaseModel, ConfigDict


class UserCreate(BaseModel):
    """Payload to create a senior user profile."""

    name: str
    phone: str | None = None
    preferred_language: str | None = None


class UserUpdate(BaseModel):
    """Payload to update an existing senior user profile."""

    name: str | None = None
    phone: str | None = None
    preferred_language: str | None = None


class UserResponse(BaseModel):
    """Serialized senior user profile."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    phone: str | None = None
    preferred_language: str | None = None
    created_at: datetime
