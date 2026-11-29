# Implementation Plan: Track 1 — Foundation

## Phase 1: Backend Skeleton & Settings
- [x] Task: Write failing tests for settings loading and `/health` endpoint
  - [x] Add pytest + httpx async test setup in `backend/tests/`
  - [x] Write test asserting `pydantic-settings` loads required env vars and `/health` returns 200
- [x] Task: Initialize `uv` FastAPI project and MVC directory structure
  - [x] Create `backend/pyproject.toml` with FastAPI, uvicorn, sqlalchemy[asyncio], asyncpg, alembic, pydantic-settings, pytest
  - [x] Create `models/`, `schemas/`, `controllers/`, `services/`, and `.env.example`
  - [x] Implement `config.py` using `pydantic-settings` and `GET /health` controller
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Database Models & Alembic Migration
- [x] Task: Write failing tests for async DB session and ORM model schemas
  - [x] Test table definitions for `users`, `guardians`, `scam_reports`, `alerts`, `pilot_logs`
  - [x] Verify `users.preferred_language` is optional fallback and `guardians` includes consent flag
- [x] Task: Implement async SQLAlchemy engine, base, and all 5 ORM models
  - [x] Implement `database.py` with async engine and session dependency
  - [x] Implement `models/user.py`, `models/guardian.py`, `models/scam_report.py`, `models/alert.py`, `models/pilot_log.py`
- [x] Task: Configure Alembic and create initial migration
  - [x] Initialize async Alembic `env.py`
  - [x] Generate initial migration and verify all 5 tables are created
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
