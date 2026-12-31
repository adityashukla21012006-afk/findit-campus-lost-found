"""Application configuration loaded from environment variables."""
import os


DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./findit.db")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = int(os.environ.get("JWT_EXPIRE_HOURS", "2"))


def get_cors_origins() -> list[str]:
    raw = os.environ.get("CORS_ORIGINS", "http://localhost:3000")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def get_jwt_secret() -> str:
    value = os.environ.get("JWT_SECRET", "")
    if len(value) < 32:
        raise RuntimeError(
            "Set JWT_SECRET to a random secret of at least 32 characters."
        )
    return value
