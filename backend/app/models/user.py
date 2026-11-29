import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class User(Base):
    """Primary senior user profile."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    # Kept only as a fallback default; the live voice agent detects language automatically.
    preferred_language: Mapped[str | None] = mapped_column(String(32), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    guardians = relationship("Guardian", back_populates="user", cascade="all, delete-orphan")
    scam_reports = relationship("ScamReport", back_populates="user")
    alerts = relationship("Alert", back_populates="user")
    pilot_logs = relationship("PilotLog", back_populates="user")
