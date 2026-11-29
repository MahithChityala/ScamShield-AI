from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from schemas.pilot import PilotLogCreate, PilotLogResponse, PilotMetricsResponse
from services.pilot_service import get_pilot_metrics, record_pilot_log

router = APIRouter(prefix="/api/v1/pilot", tags=["pilot"])


@router.post("/logs", response_model=PilotLogResponse, status_code=status.HTTP_201_CREATED)
async def create_pilot_log_endpoint(
    payload: PilotLogCreate,
    db: AsyncSession = Depends(get_db),
) -> PilotLogResponse:
    """Record a pilot telemetry event."""
    entry = await record_pilot_log(db, payload)
    return PilotLogResponse.model_validate(entry)


@router.get("/metrics", response_model=PilotMetricsResponse)
async def get_pilot_metrics_endpoint(
    db: AsyncSession = Depends(get_db),
) -> PilotMetricsResponse:
    """Return aggregated pilot dashboard metrics."""
    return await get_pilot_metrics(db)
