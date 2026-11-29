from datetime import datetime

from pydantic import BaseModel, ConfigDict


class GuardianCreate(BaseModel):
    """Payload to register a family guardian."""

    user_id: str
    name: str
    phone: str
    relationship_label: str | None = None
    consent: bool = False


class GuardianUpdate(BaseModel):
    """Payload to update guardian details or consent status."""

    name: str | None = None
    phone: str | None = None
    relationship_label: str | None = None
    consent: bool | None = None


class GuardianResponse(BaseModel):
    """Serialized guardian record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    name: str
    phone: str
    relationship_label: str | None = None
    consent: bool
    created_at: datetime
