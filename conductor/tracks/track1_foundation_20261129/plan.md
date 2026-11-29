# Implementation Plan: Track 1 — Foundation

## Phase 1: Backend Skeleton & Settings
- [ ] Task: Write failing tests for settings loading and `/health` endpoint
  - [ ] Add pytest + httpx async test setup in `backend/tests/`
  - [ ] Write test asserting `pydantic-settings` loads required env vars and `/health` returns 200
- [ ] Task: Initialize `uv` FastAPI project and MVC directory structure
  - [ ] Create `backend/pyproject.toml` with FastAPI, uvicorn, sqlalchemy[asyncio], asyncpg, alembic, pydantic-settings, pytest
  - [ ] Create `models/`, `schemas/`, `controllers/`, `services/`, and `.env.example`
  - [ ] Implement `config.py` using `pydantic-settings` and `GET /health` controller
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Database Models & Alembic Migration
- [ ] Task: Write failing tests for async DB session and ORM model schemas
  - [ ] Test table definitions for `users`, `guardians`, `scam_reports`, `alerts`, `pilot_logs`
  - [ ] Verify `users.preferred_language` is optional fallback and `guardians` includes consent flag
- [ ] Task: Implement async SQLAlchemy engine, base, and all 5 ORM models
  - [ ] Implement `database.py` with async engine and session dependency
  - [ ] Implement `models/user.py`, `models/guardian.py`, `models/scam_report.py`, `models/alert.py`, `models/pilot_log.py`
- [ ] Task: Configure Alembic and create initial migration
  - [ ] Initialize async Alembic `env.py`
  - [ ] Generate initial migration and verify all 5 tables are created
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
