# TubeBrief 🎬

> **YouTube Video Summarizer & Downloader — Part 1**  
> Paste any YouTube link and get instant video metadata previews. AI summarization and downloads arrive in Part 2.

---

## ✨ What's in Part 1

| Feature | Status |
|---|---|
| User Sign Up & Login (JWT auth) | ✅ Ready |
| Persistent sessions (localStorage) | ✅ Ready |
| YouTube URL metadata preview (yt-dlp) | ✅ Ready |
| Thumbnail / Embedded Player toggle | ✅ Ready |
| Recent video history sidebar | ✅ Ready |
| AI Summarization | 🔜 Part 2 |
| Video Download | 🔜 Part 2 |

---

## 🚀 Quick Start (Windows)

> **Prerequisites:** Python 3.11+ and Node.js 18+ must be installed.  
> Download Python: https://www.python.org/downloads/  
> Download Node.js: https://nodejs.org/en/download/

### Step 1 — Install everything (run once)

Double-click **`1_install_and_check.bat`** in the project root.

This will:
1. Verify Python 3.11+ and Node.js are on your PATH
2. Create a Python virtual environment in `/backend/venv`
3. Install all Python packages from `backend/requirements.txt`
4. Install all Node packages in `frontend/node_modules`
5. Print a **`[PASS]` / `[FAIL]`** checklist for every dependency

### Step 2 — Run the app

Double-click **`2_run_tubebrief.bat`** in the project root.

This will:
1. Check that the install step was completed
2. Open two terminal windows — one for the backend, one for the frontend
3. Wait 4 seconds and automatically open **http://localhost:5173** in your browser

---

## 🍎 macOS / Linux

```bash
# Make scripts executable (once)
chmod +x 1_install_and_check.sh 2_run_tubebrief.sh

# Step 1 — Install
./1_install_and_check.sh

# Step 2 — Run
./2_run_tubebrief.sh
```

---

## 🌐 Server URLs

| Server | URL |
|---|---|
| Frontend (Vite + React) | http://localhost:5173 |
| Backend (FastAPI) | http://localhost:8000 |
| API Docs (Swagger UI) | http://localhost:8000/docs |
| API Docs (ReDoc) | http://localhost:8000/redoc |

---

## 📁 Project Structure

```
TubeBrief/
├── backend/                # FastAPI + SQLAlchemy + yt-dlp
│   ├── app/
│   │   ├── main.py         # FastAPI app + CORS
│   │   ├── config.py       # Settings (SECRET_KEY, DB URL)
│   │   ├── database.py     # SQLAlchemy engine & session
│   │   ├── models/         # User, VideoHistory ORM models
│   │   ├── schemas/        # Pydantic request/response shapes
│   │   ├── routers/        # auth.py, video.py endpoints
│   │   └── utils/          # auth helpers, yt-dlp wrapper
│   └── requirements.txt
│
├── frontend/               # React + Vite + Tailwind CSS
│   └── src/
│       ├── App.jsx          # Router + ProtectedRoute
│       ├── pages/           # AuthPage, DashboardPage
│       ├── components/      # auth/, dashboard/, ui/
│       ├── context/         # AuthContext (global auth state)
│       └── api/client.js    # Axios + JWT interceptor
│
├── 1_install_and_check.bat  ← Double-click to install (Windows)
├── 2_run_tubebrief.bat      ← Double-click to run (Windows)
├── 1_install_and_check.sh   ← Run to install (macOS/Linux)
└── 2_run_tubebrief.sh       ← Run to start (macOS/Linux)
```

---

## 🔧 Manual Setup (Advanced)

If you prefer to run commands manually:

```bash
# Backend
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

---

## 🛡️ API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create account, returns JWT |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user (protected) |

### Video
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/video/preview` | Fetch YouTube metadata (protected) |
| GET | `/api/video/history` | Get fetch history (protected) |
| POST | `/api/video/summarize` | *(501 — Part 2)* |
| POST | `/api/video/download` | *(501 — Part 2)* |

---

## 🗄️ Database

TubeBrief uses **SQLite** (`backend/tubebrief.db`) — zero external setup needed. The file is auto-created on first run.

To migrate to PostgreSQL later, change one line in `backend/app/config.py`:
```python
DATABASE_URL = "postgresql://user:password@localhost/tubebrief"
```

---

## 🔐 Security Notes

- Passwords are hashed with **bcrypt** via passlib
- JWTs expire after **7 days** by default (configurable via `ACCESS_TOKEN_EXPIRE_MINUTES` env var)
- For production, set a strong `SECRET_KEY` environment variable

---

*Built with ❤️ using FastAPI · React · Vite · Tailwind CSS · yt-dlp · SQLAlchemy*
