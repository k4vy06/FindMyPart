"""Application configuration settings for FindMyPart backend (SQLite dev + PostgreSQL prod)."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _parse_csv(raw_value: str) -> list[str]:
    """Parse comma-separated values into a clean list."""
    return [item.strip().rstrip("/") for item in raw_value.split(",") if item.strip()]


def normalize_database_url(raw_url: str | None) -> str:
    """Normalize DATABASE_URL for SQLAlchemy + psycopg3 while preserving SQLite URLs."""
    url = (raw_url or "").strip()
    if not url:
        return f"sqlite:///{(BASE_DIR / 'findmypart.db').as_posix()}"
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _is_truthy(raw_val: str | None) -> bool:
    return (raw_val or "").strip().lower() in ("true", "1", "yes")


class Config:
    """Base configuration loaded from environment variables."""

    FLASK_ENV = os.getenv("FLASK_ENV", "production").strip().lower()
    IS_PRODUCTION = FLASK_ENV == "production"
    DEBUG = False if IS_PRODUCTION else _is_truthy(os.getenv("FLASK_DEBUG", "False"))
    TESTING = False

    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")

    SQLALCHEMY_DATABASE_URI = normalize_database_url(os.getenv("DATABASE_URL"))
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"pool_pre_ping": True, "pool_recycle": 300}
        if SQLALCHEMY_DATABASE_URI.startswith("postgresql")
        else {}
    )

    # CORS: prefer FRONTEND_ORIGIN (Render/Vercel), fall back to CORS_ORIGINS for local dev
    _raw_origins = (
        os.getenv("FRONTEND_ORIGIN")
        or os.getenv("CORS_ORIGINS")
        or ("" if IS_PRODUCTION else "http://localhost:5173,http://127.0.0.1:5173")
    )
    CORS_ORIGINS = _parse_csv(_raw_origins)

    # Demo access is disabled by default.
    # For the hackathon deployment, it can be enabled ONLY via explicit DEMO_MODE=true.
    DEMO_MODE = _is_truthy(os.getenv("DEMO_MODE", "False"))

    # Google Gemini AI image recognition (server-side only)
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip() or None
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip() or "gemini-3.8-flash"
    MAX_IMAGE_UPLOAD_MB = int(os.getenv("MAX_IMAGE_UPLOAD_MB", "10"))
    MAX_CONTENT_LENGTH = MAX_IMAGE_UPLOAD_MB * 1024 * 1024
