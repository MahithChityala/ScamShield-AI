# ScamShield AI — How to Run

Voice-first scam protection PWA for Indian senior citizens and first-time smartphone users.

---

## Prerequisites

- **Python** 3.12+ and **uv** (`uv --version`)
- **Node.js** 18+ and **npm** (`npm --version`)
- **PostgreSQL** (free-tier [Supabase](https://supabase.com) or local Docker)
- **Gemini API Key** from Google AI Studio

---

## 1. Database Setup (PostgreSQL)

### Option A: Supabase (Recommended)
1. Create a project on [supabase.com](https://supabase.com).
2. Click **Connect** → copy the **Session pooler** URI (`postgresql://...`).
3. Change the prefix from `postgresql://` to `postgresql+asyncpg://`:
   ```env
   DATABASE_URL=postgresql+asyncpg://postgres.<project-ref>:YOUR_PASSWORD@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
   ```

### Option B: Local Docker Postgres
```powershell
docker run --name scamshield-pg -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=scamshield -p 5432:5432 -d postgres:16
```
Use:
```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/scamshield
```

---

## 2. Backend Setup (`Terminal 1`)

1. Copy `backend/.env.example` to `backend/.env` and fill in your values:
   ```env
   APP_NAME=ScamShield AI
   ENVIRONMENT=development
   DATABASE_URL=postgresql+asyncpg://...
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_LIVE_MODEL=your-gemini-live-model
   GEMINI_TEXT_MODEL=your-gemini-text-model
   CORS_ORIGINS=http://localhost:5173
   ```

2. Install dependencies, run migrations, and start FastAPI:
   ```powershell
   cd backend
   uv sync
   .\.venv\Scripts\alembic.exe upgrade head
   .\.venv\Scripts\uvicorn.exe main:app --app-dir app --reload
   ```

3. Verify backend health at `http://127.0.0.1:8000/health`:
   ```json
   {"status": "ok", "database": "ok"}
   ```

---

## 3. Frontend Setup (`Terminal 2`)

```powershell
cd frontend
npm install
$env:VITE_API_BASE_URL="http://127.0.0.1:8000"
npm run dev
```

Open `http://localhost:5173` in Chrome (allow microphone access when testing **Talk Now**).

---

## 4. Running Tests & Production Build

- **Backend tests (`backend/`):**
  ```powershell
  .\.venv\Scripts\pytest.exe --cov=app --cov-report=term-missing -v
  ```
- **Frontend tests & build (`frontend/`):**
  ```powershell
  npm test
  npm run build
  ```

---

## 5. Deployment (Free Tiers)

- **Database:** Supabase Postgres (using `postgresql+asyncpg://...`)
- **Backend:** Render or Railway (`uvicorn main:app --app-dir app --host 0.0.0.0 --port $PORT`, with `CORS_ORIGINS` set to your Vercel URL)
- **Frontend:** Vercel (`frontend/`, with `VITE_API_BASE_URL` set to your backend URL)
