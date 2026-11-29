# Specification: Track 2 — Analysis Core

## Overview
Build `genai_service.py` using the official `google-genai` SDK directly (no LangChain) and expose `POST /api/v1/analyze` accepting text, audio, or image inputs. This powers the "Check a Message" screen and serves as the fallback if live voice fails.

## Functional Requirements
1. **Input Handling (`POST /api/v1/analyze`):**
   - Accept text, audio, or image (screenshot/recording/link).
   - Never persist raw audio; store only transcript and verdict in `scam_reports`.
2. **Strict JSON Output Schema:**
   - `transcript`
   - `detected_language`
   - `risk_level` (`LOW` / `MEDIUM` / `HIGH` — never `"SAFE"`)
   - `scam_category`
   - `indicators[]`
   - `confidence`
   - `needs_clarification`
   - `spoken_summary` (calm, never blaming, 3 short sentences max)
   - `advice_steps[]` (includes hang up, send no money or OTP, call 1930)
3. **Code-Mixing & Safety Bias Prompting:**
   - Handle Telugu, Hindi, Tamil, Kannada, English, and mixed speech (Tenglish, Hinglish, Tanglish).
   - Apply safety bias: OTP requests, bank credentials, AnyDesk/TeamViewer, and arrest threats raise risk even when audio is noisy.
   - Lowest verdict (`LOW`) must state: *"no warning signs found, but I cannot be sure"*.
   - Model name read from `GEMINI_TEXT_MODEL` env var.
4. **Reputation Lookup:**
   - Create mock `reputation.json` and `check_reputation` service function for phone numbers, UPI IDs, and URLs.

## Acceptance Criteria
- `POST /api/v1/analyze` returns valid strict JSON matching the schema for text, image, and audio inputs.
- `check_reputation` enriches analysis with known scam indicators from `reputation.json`.
- No raw audio is saved to disk or database.
