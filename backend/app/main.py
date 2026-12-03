from dotenv import load_dotenv
load_dotenv()

"""
BIDWISE FastAPI backend entry point.

Starts the API server, registers routers, and configures CORS so the
Vite dev server (localhost:5173) can call the API during development.
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.models.database import init_db
from app.routers import health, upload, profile, analyse


def _get_allowed_origins():
    defaults = [
        "http://localhost:5173",   # Vite default dev server
        "http://localhost:4173",   # Vite preview server
        "http://127.0.0.1:5173",
        "http://127.0.0.1:4173",
    ]
    extra = os.getenv("ALLOWED_ORIGINS", "")
    for origin in extra.split(","):
        cleaned = origin.strip()
        if cleaned and cleaned not in defaults:
            defaults.append(cleaned)
    return defaults


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs once at startup and once at shutdown."""
    # Create database tables if they don't already exist.
    init_db()
    yield
    # Nothing to clean up yet.


app = FastAPI(
    title="BIDWISE API",
    description="AI-powered Tender Intelligence backend",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — allow the React dev server (and any ALLOWED_ORIGINS from env) to call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router)
app.include_router(upload.router)
app.include_router(profile.router)
app.include_router(analyse.router)


@app.get("/")
def root():
    return {"message": "BIDWISE API is running. Visit /docs for the API explorer."}

