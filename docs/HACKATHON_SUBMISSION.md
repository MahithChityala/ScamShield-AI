# ScamShield AI — Hackathon Submission

## 1. Problem
Indian senior citizens (55+) and first-time smartphone users are heavily targeted by phone and message scams—including digital arrest extortion, fake KYC warnings, OTP theft, UPI fraud, and fake courier seizures. Existing scam tools are text-heavy, English-first, require manual language selection, or confuse low-literacy users when they are under panic and pressure.

## 2. Solution
**ScamShield AI** is a voice-first, accessible PWA (`20px+` high-contrast vanilla CSS, one main action per screen) built around a single giant mic button:
- **Automatic Multilingual Live Voice:** Powered by the Gemini Live API, the agent detects Telugu, Hindi, Tamil, Kannada, English, and code-mixed speech (Tenglish, Hinglish, Tanglish) without language buttons and switches mid-call if the user switches.
- **Calm, Safety-Biased Guidance:** Asks at most two short follow-ups, explains in three short sentences, gives three safety steps (hang up, send no money or OTP, call 1930), and never declares anything "safe" (`LOW` always states *"No warning signs found, but I cannot be sure."*).
- **Check a Message & Offline Protection:** Supports screenshot, audio, and text/link checks via `POST /api/v1/analyze` (never storing raw audio), plus an offline safety card read aloud via `window.speechSynthesis`.
- **Consent-First Family Alerts:** Guardians are contacted via free WhatsApp click-to-send (`wa.me`) links only after explicit user confirmation and an enabled guardian `consent` flag.

## 3. Architecture
- **Frontend (`frontend/`):** React + Vite + vanilla CSS PWA (`react-router-dom`, `lucide-react`, no Tailwind CSS). Captures 16 kHz mono PCM in 100 ms chunks via an `AudioWorklet` (`pcm-processor.worklet.js`), plays back 24 kHz PCM via `PcmPlaybackQueue`, and opens one WebSocket to Gemini Live (`contextWindowCompression` + `sessionResumption`).
- **Backend (`backend/`):** Python FastAPI managed with `uv` in an MVC layout (`models/`, `schemas/`, `controllers/`, `services/`), using the official `google-genai` SDK directly (no LangChain). `GEMINI_API_KEY` stays on the server; `POST /api/v1/token` mints short-lived ephemeral tokens for browser Live sessions.
- **Database:** PostgreSQL with async SQLAlchemy and Alembic migrations across 5 tables: `users`, `guardians`, `scam_reports` (transcripts & verdicts only), `alerts`, and `pilot_logs`.
- **Agent Tools & Services:** `check_reputation` (backed by `reputation.json`), `send_guardian_alert` (consent-guarded), and `whatsapp_service.py` (swappable single-function `wa.me` dispatcher).

## 4. Pilot Metrics & Validation
- **50-Senior Pilot Targets:**
  - `>= 80%` hang-up / payment-refusal rate after verdict.
  - `< 5 seconds` verdict latency.
  - `< 2 minutes` guardian alert open time.
- **Telemetry & Dashboard:** `POST /api/v1/pilot/logs` and `GET /api/v1/pilot/metrics` feed the `/pilot` dashboard (`PilotDashboardPage.tsx`), tracking hang-up/refusal rate, average verdict latency, `<= 5s` compliance, alert open time, and detected language breakdown.
- **Automated Verification:** Backend `pytest` suite and frontend `vitest` + `tsc -b && vite build` verify health, ORM models, Alembic migrations, `POST /api/v1/analyze`, `POST /api/v1/token`, Guardian CRUD + consent enforcement, `wa.me` alert logging, Senior UI routes, and `/pilot` KPI aggregation.

## 5. Next Steps
1. Run the 50-senior field pilot and monitor live KPIs on `/pilot` to tune code-mixing prompts and noisy-line thresholds.
2. Swap `dispatch_whatsapp_alert` in `whatsapp_service.py` to the WhatsApp Business API (or optional Telegram bot) for automated delivery at scale.
3. Expand `reputation.json` to a live crowdsourced/government-fed scam number and UPI threat feed.
