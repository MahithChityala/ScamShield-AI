# Specification: Track 9 — Pilot Telemetry Wiring, Live Tool DB Integration & Deployment

## Overview
Connect frontend user actions to `pilot_logs` telemetry, wire the Gemini Live `send_guardian_alert` tool to PostgreSQL, add optional Telegram alert support, and provide deployment manifests for Vercel and Render/Railway.

## Functional Requirements
1. **Frontend → `pilot_logs` Telemetry:**
   - Measure `verdict_latency_ms` on `LiveCallPage` and `CheckMessagePage` and post to `POST /api/v1/pilot/logs`.
   - Log `action_taken` (`hung_up` / `refused_payment`) from `VerdictPage` and `alert_opened_seconds` when `Open WhatsApp Alert` is tapped.
2. **Live Voice `send_guardian_alert` DB Wiring:**
   - Update `POST /api/v1/live/tools` so `send_guardian_alert` looks up the active user's consented guardian in Postgres, builds the `wa.me` link, persists an `Alert` row, and displays `Open WhatsApp Alert` directly inside `LiveCallPage`.
3. **Deployment & Optional Telegram:**
   - Add `vercel.json` (frontend SPA rewrite), `backend/Dockerfile` and `render.yaml` (backend), and optional Telegram bot dispatch behind `whatsapp_service.py` when `TELEGRAM_BOT_TOKEN` is configured.

## Acceptance Criteria
- `/pilot` metrics populate automatically from real user sessions.
- Mid-call `send_guardian_alert` tool calls persist to `alerts` (with consent) and surface a `wa.me` link in `LiveCallPage`.
- Deployment configs build and validate cleanly.
