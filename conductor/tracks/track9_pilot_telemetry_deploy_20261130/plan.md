# Implementation Plan: Track 9 — Pilot Telemetry Wiring, Live Tool DB Integration & Deployment

## Phase 1: Live Tool DB Wiring & Pilot Telemetry
- [x] Task: Write failing tests for DB-backed `send_guardian_alert` live tool and frontend telemetry posting
  - [x] Test `POST /api/v1/live/tools` looking up consented guardian and persisting `Alert`
  - [x] Test frontend posting `verdict_latency_ms`, `action_taken`, and `alert_opened_seconds`
- [x] Task: Implement DB-backed `send_guardian_alert` in `token_controller.py` and wire `POST /api/v1/pilot/logs` in frontend
  - [x] Update `backend/app/controllers/token_controller.py` and `frontend/src/pages/LiveCallPage.tsx`, `CheckMessagePage.tsx`, `VerdictPage.tsx`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Optional Telegram & Deployment Configs
- [x] Task: Write tests for optional Telegram alert helper and add deployment configs
  - [x] Add optional Telegram helper in `whatsapp_service.py`
  - [x] Add `frontend/vercel.json`, `backend/Dockerfile`, and `render.yaml`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
