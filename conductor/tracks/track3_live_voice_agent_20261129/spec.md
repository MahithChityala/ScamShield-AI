# Specification: Track 3 — Live Voice Agent

## Overview
Enable real-time voice interaction using the Gemini Live API (agent mode, native audio—not Live Translate). The backend mints short-lived ephemeral tokens so `GEMINI_API_KEY` never leaves the server, and the browser connects over a single WebSocket to Gemini Live.

## Functional Requirements
1. **Ephemeral Token Endpoint (`POST /api/v1/token`):**
   - Mint short-lived ephemeral token using `google-genai` and `GEMINI_LIVE_MODEL` env var.
   - Keep `GEMINI_API_KEY` strictly in backend `.env`.
2. **Browser Audio & WebSocket Pipeline:**
   - Capture 16 kHz mono PCM in 100 ms chunks via `AudioWorklet`.
   - Play back 24 kHz PCM responses via a playback queue.
   - Open one WebSocket to Gemini Live with context window compression and session resumption enabled.
3. **Agent Persona & Multilingual Switching:**
   - System instruction enforces calm, never-blaming scam-advisor persona, at most 2 short follow-ups, 3-sentence explanation, 3 safety steps (hang up, send no money/OTP, call 1930), and never declaring anything "safe".
   - Instruction: *"reply in the language the user last spoke"* (no manual language buttons).
   - Display live transcript and a detected-language badge.
4. **Agent Tools:**
   - `check_reputation`: look up phone numbers, UPI IDs, or links mentioned during the call.
   - `send_guardian_alert`: runs **only** after the user clearly says yes (spoken or tapped).

## Acceptance Criteria
- `POST /api/v1/token` returns a valid short-lived ephemeral token.
- Live WebSocket session supports context window compression and session resumption.
- Switching from Telugu to Hindi mid-call is followed by the agent in Hindi.
- Live transcript and detected-language badge update in real time.
- `send_guardian_alert` is blocked unless explicit user consent is given.
