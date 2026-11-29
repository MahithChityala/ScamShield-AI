from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AlertCreate(BaseModel):
    """Request to dispatch a guardian alert after explicit user consent."""

    user_id: str
    guardian_id: str
    report_id: str | None = None
    message: str
    user_confirmed: bool


class AlertResponse(BaseModel):
    """Serialized guardian alert record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    guardian_id: str
    report_id: str | None = None
    channel: str
    message: str
    wa_link: str | None = None
    consent_confirmed: bool
    opened_at: datetime | None = None
    created_at: datetime
