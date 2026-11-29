# Implementation Plan: Track 2 — Analysis Core

## Phase 1: Reputation Service & Schemas
- [ ] Task: Write failing tests for `check_reputation` and `AnalyzeResponse` schema
  - [ ] Test known scam phone/URL/UPI hits and unknown misses in `reputation.json`
  - [ ] Validate `risk_level` enum (`LOW`, `MEDIUM`, `HIGH` only) and required fields
- [ ] Task: Implement `reputation.json`, `check_reputation`, and Pydantic schemas
  - [ ] Create mock `reputation.json` dataset
  - [ ] Implement `services/reputation_service.py` (`check_reputation`)
  - [ ] Implement `schemas/analysis.py`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: GenAI Service & `/api/v1/analyze` Endpoint
- [ ] Task: Write failing tests for `genai_service.py` and `POST /api/v1/analyze`
  - [ ] Mock `google-genai` client to test text, image, and audio analysis
  - [ ] Verify code-mixing prompt, safety-bias triggers (OTP, AnyDesk, arrest threat), and `LOW` wording
  - [ ] Verify transcript + verdict persistence in `scam_reports` without storing raw audio
- [ ] Task: Implement `services/genai_service.py` and `controllers/analyze_controller.py`
  - [ ] Use official `google-genai` SDK with `GEMINI_TEXT_MODEL` env var and strict JSON output
  - [ ] Wire `POST /api/v1/analyze` route and persist `scam_reports` record
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
