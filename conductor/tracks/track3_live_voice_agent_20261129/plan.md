# Implementation Plan: Track 3 — Live Voice Agent

## Phase 1: Ephemeral Token Minting & Tool Contracts
- [x] Task: Write failing tests for `POST /api/v1/token` and live agent tool definitions
  - [x] Test ephemeral token generation using mocked `google-genai` client and `GEMINI_LIVE_MODEL`
  - [x] Test `check_reputation` and `send_guardian_alert` tool schemas and consent guard
- [x] Task: Implement `POST /api/v1/token` and live system instruction / tool declarations
  - [x] Implement token minting service in `services/genai_service.py`
  - [x] Expose `POST /api/v1/token` in `controllers/token_controller.py`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions 9d997e0

## Phase 2: Browser AudioWorklet & Gemini Live WebSocket Client
- [x] Task: Write failing tests for PCM audio chunking/playback queue and WebSocket session manager
  - [x] Test 16 kHz mono 100 ms chunking and 24 kHz playback queue behavior
  - [x] Test tool call dispatch (`check_reputation`, `send_guardian_alert` with consent check) and session resumption
- [x] Task: Implement `AudioWorklet` processor, playback queue, and Gemini Live WebSocket service
  - [x] Implement `AudioWorklet` (16 kHz mono PCM, 100 ms) and 24 kHz playback queue
  - [x] Connect WebSocket with context window compression, session resumption, live transcript, and detected-language badge
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions 9d997e0
