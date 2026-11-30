# Technology Stack — ScamShield AI

- **Frontend:** React + Vite, Material UI (`@mui/material`) + vanilla CSS (no Tailwind CSS), `react-router-dom`, `lucide-react`. PWA. Audio capture with an `AudioWorklet` (16 kHz mono PCM, 100 ms chunks); playback queue for 24 kHz PCM.
- **Backend:** Python FastAPI managed with `uv`. MVC layout: `models/`, `schemas/`, `controllers/`, `services/`.
- **Database:** PostgreSQL, async SQLAlchemy, Alembic. Tables: `users`, `guardians`, `scam_reports`, `alerts`, `pilot_logs`.
- **AI:** Official `google-genai` SDK directly. **No LangChain.**
  - Live voice agent: Gemini Live API (agent mode, native audio). Not Live Translate.
  - Text/file analysis: Standard Gemini call returning strict JSON.
  - Model names come from env vars (`GEMINI_LIVE_MODEL`, `GEMINI_TEXT_MODEL`). Check current Google docs for names and free-tier limits before hardcoding anything.
- **Secrets:** `GEMINI_API_KEY` lives only in backend `.env`. The browser gets a short-lived ephemeral token from `POST /api/v1/token`.
- **Guardian Alerts:** WhatsApp click-to-send link (`https://wa.me/<number>?text=<url-encoded message>`), free. Telegram bot is an optional extra. Paid WhatsApp Business API is a production upgrade, kept behind one service function so it can be swapped in.
- **Hosting (free tiers):** Frontend on Vercel, backend on Render or Railway, Postgres on Supabase.
