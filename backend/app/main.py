"""FastAPI application entry point for the FindIt Campus Lost & Found API."""
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api import admin, auth, claims, items
from app.api.deps import get_db
from app.core.config import get_cors_origins

app = FastAPI(title="FindIt API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(items.router)
app.include_router(claims.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["Health"])
def health_check(session: Session = Depends(get_db)) -> dict[str, str]:
    session.execute(select(1))
    return {"status": "healthy"}
