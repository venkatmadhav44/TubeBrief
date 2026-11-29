from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import ALLOWED_ORIGINS
from app.database import Base, engine
from app.models import user as _user_model  # noqa: F401 — register models
from app.models import video_history as _vh_model  # noqa: F401
from app.models import video_summary as _vs_model  # noqa: F401
from app.routers import auth, video


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup (idempotent — SQLAlchemy checks existence)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="TubeBrief API",
    description="YouTube Video Summarizer & Downloader",
    version="2.0.0",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(video.router)


@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "app": "TubeBrief API", "version": "1.0.0"}


@app.get("/health", tags=["health"])
def health():
    return {"status": "healthy"}
