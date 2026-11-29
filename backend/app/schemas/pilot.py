from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PilotLogCreate(BaseModel):
    """Telemetry payload recorded for a completed senior session."""

    user_id: str | None = None
    report_id: str | None = None
    verdict_latency_ms: int
    action_taken: str | None = None
    alert_opened_seconds: int | None = None
    detected_language: str | None = None


class PilotLogResponse(BaseModel):
    """Serialized pilot telemetry event."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str | None = None
    report_id: str | None = None
    verdict_latency_ms: int
    action_taken: str | None = None
    alert_opened_seconds: int | None = None
    detected_language: str | None = None
    created_at: datetime


class PilotMetricsResponse(BaseModel):
    """Aggregated 50-senior pilot KPI metrics."""

    total_sessions: int
    hangup_refusal_rate_pct: float
    avg_verdict_latency_ms: float
    within_5s_pct: float
    avg_alert_open_seconds: float
    within_2m_pct: float
    language_breakdown: dict[str, int]
