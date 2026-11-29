import uuid
from collections import Counter
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.pilot_log import PilotLog
from schemas.pilot import PilotLogCreate, PilotMetricsResponse

SAFE_ACTIONS = {"hung_up", "refused_payment"}


async def record_pilot_log(db: AsyncSession, payload: PilotLogCreate) -> PilotLog:
    """Persist a pilot telemetry record without any raw audio."""
    entry = PilotLog(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        report_id=payload.report_id,
        verdict_latency_ms=payload.verdict_latency_ms,
        action_taken=payload.action_taken,
        alert_opened_seconds=payload.alert_opened_seconds,
        detected_language=payload.detected_language,
        created_at=datetime.now(timezone.utc),
    )
    db.add(entry)
    await db.commit()
    return entry


async def get_pilot_metrics(db: AsyncSession) -> PilotMetricsResponse:
    """Compute aggregated pilot KPIs from pilot_logs."""
    result = await db.execute(select(PilotLog))
    logs = list(result.scalars().all())
    total = len(logs)

    if total == 0:
        return PilotMetricsResponse(
            total_sessions=0,
            hangup_refusal_rate_pct=0.0,
            avg_verdict_latency_ms=0.0,
            within_5s_pct=0.0,
            avg_alert_open_seconds=0.0,
            within_2m_pct=0.0,
            language_breakdown={},
        )

    safe_action_count = sum(1 for log in logs if (log.action_taken or "") in SAFE_ACTIONS)
    within_5s_count = sum(1 for log in logs if log.verdict_latency_ms <= 5000)
    avg_latency = sum(log.verdict_latency_ms for log in logs) / total

    alert_times = [log.alert_opened_seconds for log in logs if log.alert_opened_seconds is not None]
    avg_alert = sum(alert_times) / len(alert_times) if alert_times else 0.0
    within_2m_pct = (
        round((sum(1 for t in alert_times if t <= 120) / len(alert_times)) * 100, 1)
        if alert_times
        else 0.0
    )

    languages = Counter(log.detected_language or "unknown" for log in logs)

    return PilotMetricsResponse(
        total_sessions=total,
        hangup_refusal_rate_pct=round((safe_action_count / total) * 100, 1),
        avg_verdict_latency_ms=round(avg_latency, 1),
        within_5s_pct=round((within_5s_count / total) * 100, 1),
        avg_alert_open_seconds=round(avg_alert, 1),
        within_2m_pct=within_2m_pct,
        language_breakdown=dict(languages),
    )
