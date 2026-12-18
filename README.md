# FindMyPart

AI-powered industrial B2B spare-parts discovery platform connecting factory maintenance and procurement teams with nearby manufacturers, dealers, suppliers, and repair shops.

## Architecture

- **Frontend:** React + Vite + Tailwind CSS (Vercel)
- **Backend:** Python Flask + Flask-SQLAlchemy + Gunicorn (Render)
- **Database:** SQLite (local dev) / PostgreSQL (Neon in production)
- **AI:** Google Gemini (`google-genai`, model `gemini-3.8-flash`)

## Local Development

### 1. Backend (Flask + SQLite)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
# Add GEMINI_API_KEY and set DEMO_MODE=True for local MVP testing
$env:FLASK_APP="run.py"
.\.venv\Scripts\flask.exe db upgrade
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe run.py
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

## Live Deployment Guide (Neon + Render + Vercel)

### 1. Database — Neon PostgreSQL
1. Create a project and database in [Neon](https://neon.tech/).
2. Copy the PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require`).
3. Do not commit this URL to Git.

### 2. Backend — Render
1. Deploy using the root `render.yaml` Blueprint (or create a Web Service with **Root Directory:** `backend`).
2. **Build Command:**
   ```bash
   pip install -r requirements.txt && FLASK_APP=run.py flask db upgrade
   ```
3. **Start Command:**
   ```bash
   gunicorn --bind 0.0.0.0:$PORT --workers 2 run:app
   ```
4. **Health Check Path:** `/api/health`
5. **Required Environment Variables:**
   - `FLASK_ENV=production`
   - `FLASK_DEBUG=False`
   - `SECRET_KEY=<strong-random-secret>`
   - `DATABASE_URL=<your-neon-postgresql-url>`
   - `FRONTEND_ORIGIN=https://your-vercel-app.vercel.app`
   - `DEMO_MODE=true` *(kept `False` by default; set to `true` only if you want public hackathon demo operations enabled)*
   - `GEMINI_API_KEY=<your-gemini-api-key>`
   - `GEMINI_MODEL=gemini-3.8-flash`
6. After first deploy, run the idempotent demo seed once from Render Shell (or locally with `DATABASE_URL` set):
   ```bash
   python seed.py
   ```

### 3. Frontend — Vercel
1. Import the repository into [Vercel](https://vercel.com/).
2. Set **Root Directory** to `frontend`.
3. **Build Command:** `npm run build` | **Output Directory:** `dist`
4. **Environment Variable:**
   - `VITE_API_BASE_URL=https://your-render-service.onrender.com`
5. Deploy, then ensure `FRONTEND_ORIGIN` on Render matches your exact Vercel URL (without a trailing slash).

## Key API Endpoints

- `GET /api/health` — Backend & database health check (`SELECT 1`).
- `POST /api/ai/identify` — Gemini image identification + safe SQLite/PostgreSQL Part ID matching.
- `GET /api/parts/categories`, `GET/POST /api/parts`, `GET/PATCH /api/parts/<part_code>`.
- `GET/POST /api/inventory`, `GET/PATCH/DELETE /api/inventory/<id_or_code>`.
- `GET /api/inventory/search?part_code=PL-BRG-00001&lat=...&lng=...` — Nearby discovery with Haversine distance.
- `GET/POST /api/requests`, `PATCH /api/requests/<id_or_code>/status`.
