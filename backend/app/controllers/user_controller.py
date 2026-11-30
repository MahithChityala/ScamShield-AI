import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.user import User
from schemas.user import UserCreate, UserResponse

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user_endpoint(
    payload: UserCreate,
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    """Create a new senior user profile."""
    user = User(
        id=str(uuid.uuid4()),
        name=payload.name,
        phone=payload.phone,
        preferred_language=payload.preferred_language,
        created_at=datetime.now(timezone.utc),
    )
    db.add(user)
    await db.commit()
    return UserResponse.model_validate(user)


@router.get("", response_model=list[UserResponse])
async def list_users_endpoint(
    db: AsyncSession = Depends(get_db),
) -> list[UserResponse]:
    """List all senior user profiles."""
    result = await db.execute(select(User).order_by(User.created_at.asc()))
    return [UserResponse.model_validate(u) for u in result.scalars().all()]
