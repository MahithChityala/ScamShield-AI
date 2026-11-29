import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.guardian import Guardian
from schemas.guardian import GuardianCreate, GuardianUpdate


async def create_guardian(db: AsyncSession, payload: GuardianCreate) -> Guardian:
    """Create and persist a guardian record."""
    guardian = Guardian(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        name=payload.name,
        phone=payload.phone,
        relationship_label=payload.relationship_label,
        consent=payload.consent,
        created_at=datetime.now(timezone.utc),
    )
    db.add(guardian)
    await db.commit()
    return guardian


async def list_guardians(db: AsyncSession, user_id: str | None = None) -> list[Guardian]:
    """Return guardians, optionally filtered by user_id."""
    stmt = select(Guardian)
    if user_id:
        stmt = stmt.where(Guardian.user_id == user_id)
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def update_guardian(
    db: AsyncSession,
    guardian_id: str,
    payload: GuardianUpdate,
) -> Guardian | None:
    """Update an existing guardian's fields or consent flag."""
    guardian = await db.get(Guardian, guardian_id)
    if guardian is None:
        return None

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(guardian, field, value)

    await db.commit()
    return guardian


async def delete_guardian(db: AsyncSession, guardian_id: str) -> bool:
    """Delete a guardian by ID; returns False if not found."""
    guardian = await db.get(Guardian, guardian_id)
    if guardian is None:
        return False

    await db.delete(guardian)
    await db.commit()
    return True
