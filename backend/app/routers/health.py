"""
Health check endpoint.

The frontend calls /health to confirm the backend is reachable.
"""
from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health_check():
    """
    Returns a simple status message so the frontend can verify
    the backend server is running.
    """
    return {"status": "ok", "message": "BIDWISE backend is running"}
