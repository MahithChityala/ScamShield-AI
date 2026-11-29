import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class PilotLog(Base):
    """Pilot telemetry event for measuring latency, hang-up rate, and alert open time."""

    __tablename__ = "pilot_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    report_id: Mapped[str | None] = mapped_column(
        ForeignKey("scam_reports.id", ondelete="SET NULL"),
        nullable=True,
    )
    verdict_latency_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    action_taken: Mapped[str | None] = mapped_column(String(64), nullable=True)
    alert_opened_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    detected_language: Mapped[str | None] = mapped_column(String(32), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = relationship("User", back_populates="pilot_logs")
    report = relationship("ScamReport", back_populates="pilot_logs")
