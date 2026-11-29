# Specification: Track 1 — Foundation

## Overview
Initialize the Python FastAPI backend managed with `uv`, following an MVC layout (`models/`, `schemas/`, `controllers/`, `services/`), configured via `pydantic-settings`, and backed by async PostgreSQL with SQLAlchemy and Alembic migrations.

## Functional Requirements
1. **Project Skeleton (`uv` + FastAPI):**
   - Initialize backend with `uv` (`pyproject.toml`, `.env.example`).
   - Organize source into `models/`, `schemas/`, `controllers/`, and `services/`.
   - Load configuration via `pydantic-settings` (`DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_LIVE_MODEL`, `GEMINI_TEXT_MODEL`, etc.).
2. **Async PostgreSQL & Models:**
   - Configure async SQLAlchemy engine and session dependency.
   - Define ORM models for: `users` (keeping `preferred_language` only as a fallback default), `guardians` (including explicit consent flag), `scam_reports` (transcripts and verdicts only—never raw audio), `alerts`, and `pilot_logs`.
3. **Alembic Migrations:**
   - Configure Alembic for async SQLAlchemy.
   - Generate and apply initial migration creating all five tables.
4. **Health Endpoint:**
   - Expose `GET /health` verifying app readiness and database connectivity, returning HTTP `200`.

## Acceptance Criteria
- `GET /health` returns HTTP `200` with status OK and DB connectivity confirmed.
- Alembic migration runs cleanly and all 5 tables (`users`, `guardians`, `scam_reports`, `alerts`, `pilot_logs`) exist in Postgres.
- No raw audio column or storage mechanism exists in `scam_reports`.

## Out of Scope
- Gemini AI integration (Track 2 / Track 3).
- Frontend UI (Track 5).
