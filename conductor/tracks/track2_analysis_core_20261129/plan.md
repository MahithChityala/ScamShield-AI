# Implementation Plan: Track 2 — Analysis Core

## Phase 1: Reputation Service & Schemas
- [x] Task: Write failing tests for `check_reputation` and `AnalyzeResponse` schema
  - [x] Test known scam phone/URL/UPI hits and unknown misses in `reputation.json`
  - [x] Validate `risk_level` enum (`LOW`, `MEDIUM`, `HIGH` only) and required fields
- [x] Task: Implement `reputation.json`, `check_reputation`, and Pydantic schemas
  - [x] Create mock `reputation.json` dataset
  - [x] Implement `services/reputation_service.py` (`check_reputation`)
  - [x] Implement `schemas/analysis.py`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions f21b54f

## Phase 2: GenAI Service & `/api/v1/analyze` Endpoint
- [x] Task: Write failing tests for `genai_service.py` and `POST /api/v1/analyze`
  - [x] Mock `google-genai` client to test text, image, and audio analysis
  - [x] Verify code-mixing prompt, safety-bias triggers (OTP, AnyDesk, arrest threat), and `LOW` wording
  - [x] Verify transcript + verdict persistence in `scam_reports` without storing raw audio
- [x] Task: Implement `services/genai_service.py` and `controllers/analyze_controller.py`
  - [x] Use official `google-genai` SDK with `GEMINI_TEXT_MODEL` env var and strict JSON output
  - [x] Wire `POST /api/v1/analyze` route and persist `scam_reports` record
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions f21b54f
