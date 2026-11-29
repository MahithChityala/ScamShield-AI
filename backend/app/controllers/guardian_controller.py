from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from schemas.guardian import GuardianCreate, GuardianResponse, GuardianUpdate
from services.guardian_service import (
    create_guardian,
    delete_guardian,
    list_guardians,
    update_guardian,
)

router = APIRouter(prefix="/api/v1/guardians", tags=["guardians"])


@router.post("", response_model=GuardianResponse, status_code=status.HTTP_201_CREATED)
async def create_guardian_endpoint(
    payload: GuardianCreate,
    db: AsyncSession = Depends(get_db),
) -> GuardianResponse:
    """Create a family guardian with explicit consent tracking."""
    guardian = await create_guardian(db, payload)
    return GuardianResponse.model_validate(guardian)


@router.get("", response_model=list[GuardianResponse])
async def list_guardians_endpoint(
    user_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[GuardianResponse]:
    """List guardians, optionally filtered by user_id."""
    guardians = await list_guardians(db, user_id=user_id)
    return [GuardianResponse.model_validate(g) for g in guardians]


@router.patch("/{guardian_id}", response_model=GuardianResponse)
async def update_guardian_endpoint(
    guardian_id: str,
    payload: GuardianUpdate,
    db: AsyncSession = Depends(get_db),
) -> GuardianResponse:
    """Update guardian details or consent flag."""
    guardian = await update_guardian(db, guardian_id, payload)
    if guardian is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Guardian not found")
    return GuardianResponse.model_validate(guardian)


@router.delete("/{guardian_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_guardian_endpoint(
    guardian_id: str,
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Delete a guardian by ID."""
    deleted = await delete_guardian(db, guardian_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Guardian not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
