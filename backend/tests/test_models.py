from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import Session

from database import Base


def test_all_five_tables_exist_and_no_raw_audio_column() -> None:
    """All 5 core tables must be registered and scam_reports must never store raw audio."""
    import models  # noqa: F401

    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)

    inspector = inspect(engine)
    table_names = set(inspector.get_table_names())
    scam_report_cols = [c["name"] for c in inspector.get_columns("scam_reports")]
    guardian_cols = [c["name"] for c in inspector.get_columns("guardians")]
    user_cols = {c["name"]: c for c in inspector.get_columns("users")}
    engine.dispose()

    assert {"users", "guardians", "scam_reports", "alerts", "pilot_logs"}.issubset(table_names)
    assert "consent" in guardian_cols
    assert "preferred_language" in user_cols
    assert user_cols["preferred_language"]["nullable"] is True
    for forbidden in ("audio", "raw_audio", "audio_bytes", "audio_blob", "recording_url"):
        assert forbidden not in scam_report_cols


def test_create_user_and_guardian_with_consent() -> None:
    """ORM models should persist users, guardians, reports, alerts, and pilot logs."""
    from models.alert import Alert
    from models.guardian import Guardian
    from models.pilot_log import PilotLog
    from models.scam_report import ScamReport
    from models.user import User

    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        user = User(name="Lakshmi", phone="+919876543210")
        session.add(user)
        session.flush()

        guardian = Guardian(
            user_id=user.id,
            name="Ravi",
            phone="+919876543211",
            relationship_label="Son",
            consent=True,
        )
        session.add(guardian)
        session.flush()

        report = ScamReport(
            user_id=user.id,
            source="live_call",
            transcript="Sir, your KYC is blocked, share OTP",
            detected_language="en-IN",
            risk_level="HIGH",
            scam_category="fake_kyc",
            indicators=["OTP request", "KYC urgency"],
            confidence=0.95,
            spoken_summary="This looks like a fake KYC scam.",
            advice_steps=["Hang up", "Send no money or OTP", "Call 1930"],
        )
        session.add(report)
        session.flush()

        alert = Alert(
            user_id=user.id,
            guardian_id=guardian.id,
            report_id=report.id,
            channel="whatsapp",
            message="Possible scam detected",
            wa_link="https://wa.me/919876543211?text=Possible%20scam%20detected",
            consent_confirmed=True,
        )
        pilot_log = PilotLog(
            user_id=user.id,
            report_id=report.id,
            verdict_latency_ms=1800,
            action_taken="hung_up",
            detected_language="en-IN",
        )
        session.add_all([alert, pilot_log])
        session.commit()

        assert user.id is not None
        assert guardian.consent is True
        assert report.risk_level == "HIGH"
        assert alert.consent_confirmed is True
        assert pilot_log.verdict_latency_ms == 1800

    engine.dispose()
