import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.user import User
from schemas.user import UserCreate, UserResponse, UserUpdate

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


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user_endpoint(
    user_id: str,
    payload: UserUpdate,
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    """Update a senior user's profile details."""
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, field, value)

    await db.commit()
    return UserResponse.model_validate(user)
