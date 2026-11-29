# Implementation Plan: Track 3 — Live Voice Agent

## Phase 1: Ephemeral Token Minting & Tool Contracts
- [ ] Task: Write failing tests for `POST /api/v1/token` and live agent tool definitions
  - [ ] Test ephemeral token generation using mocked `google-genai` client and `GEMINI_LIVE_MODEL`
  - [ ] Test `check_reputation` and `send_guardian_alert` tool schemas and consent guard
- [ ] Task: Implement `POST /api/v1/token` and live system instruction / tool declarations
  - [ ] Implement token minting service in `services/genai_service.py`
  - [ ] Expose `POST /api/v1/token` in `controllers/token_controller.py`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Browser AudioWorklet & Gemini Live WebSocket Client
- [ ] Task: Write failing tests for PCM audio chunking/playback queue and WebSocket session manager
  - [ ] Test 16 kHz mono 100 ms chunking and 24 kHz playback queue behavior
  - [ ] Test tool call dispatch (`check_reputation`, `send_guardian_alert` with consent check) and session resumption
- [ ] Task: Implement `AudioWorklet` processor, playback queue, and Gemini Live WebSocket service
  - [ ] Implement `AudioWorklet` (16 kHz mono PCM, 100 ms) and 24 kHz playback queue
  - [ ] Connect WebSocket with context window compression, session resumption, live transcript, and detected-language badge
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
