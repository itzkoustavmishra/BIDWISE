"""
Tender analysis endpoint.

Receives tender text (from upload) and company profile,
calls the AI service, and returns the analysis result.
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
import json

from app.models.database import Analysis, get_db
from app.services.ai_analyser import analyse_tender

router = APIRouter(prefix="/api", tags=["analysis"])


class AnalysisRequest(BaseModel):
    """
    Request payload for tender analysis.

    Contains the extracted tender pages and the company profile.
    """
    tender_filename: str = Field(..., min_length=1)
    tender_pages: List[Dict[str, Any]]  # [{page_number, text}, ...]
    full_text: str = Field(..., min_length=10)
    company: Dict[str, Any]  # Company profile fields


class AnalysisResponse(BaseModel):
    """Response after analysis completes."""
    analysis_id: int
    tender_filename: str
    company_name: str
    bid_score: float
    recommendation: str
    result: Dict[str, Any]  # Full analysis JSON
    message: str


@router.post("/analyse-tender", response_model=AnalysisResponse)
def analyse_tender_endpoint(
    request: AnalysisRequest,
    db: Session = Depends(get_db)
):
    """
    Analyse a tender against a company profile using AI.

    Steps:
    1. Validate the request
    2. Call Gemini API with tender text + company profile
    3. Parse the structured JSON response
    4. Save the analysis to the database
    5. Return the result to the frontend

    Args:
        request: Tender pages and company profile
        db: Database session

    Returns:
        Analysis result with score, recommendation, findings, and checklist

    Raises:
        HTTPException: If analysis fails (API error, invalid response, etc.)
    """
    company_name = request.company.get("company_name", "Unknown")

    # Call the AI analysis service
    try:
        analysis_result = analyse_tender(
            tender_pages=request.tender_pages,
            full_text=request.full_text,
            company=request.company
        )
    except RuntimeError as e:
        # API key not configured
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    except ValueError as e:
        # Gemini returned invalid JSON or missing fields
        raise HTTPException(
            status_code=500,
            detail=f"AI analysis failed: {str(e)}"
        )
    except Exception as e:
        # Unexpected error from Gemini API
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error during analysis: {str(e)}"
        )

    # Extract key fields from the AI result
    bid_score = analysis_result.get("bid_score", 0)
    recommendation = analysis_result.get("recommendation", "REVIEW")

    # Save the analysis to the database
    new_analysis = Analysis(
        company_name=company_name,
        tender_filename=request.tender_filename,
        bid_score=bid_score,
        recommendation=recommendation,
        analysis_json=json.dumps(analysis_result)  # Store full result as JSON text
    )
    db.add(new_analysis)
    db.commit()
    db.refresh(new_analysis)

    return AnalysisResponse(
        analysis_id=new_analysis.id,
        tender_filename=request.tender_filename,
        company_name=company_name,
        bid_score=bid_score,
        recommendation=recommendation,
        result=analysis_result,
        message="Analysis completed successfully"
    )


@router.get("/analyses")
def get_all_analyses(db: Session = Depends(get_db)):
    """
    Retrieve all saved analyses (most recent first).

    Returns:
        List of analysis summaries with ID, company, tender, score, recommendation, and mode
    """
    analyses = db.query(Analysis).order_by(Analysis.created_at.desc()).all()

    summaries = []
    for a in analyses:
        parsed: Dict[str, Any] = {}
        if a.analysis_json:
            try:
                parsed = json.loads(a.analysis_json)
            except json.JSONDecodeError:
                parsed = {}
        is_demo = bool(
            parsed.get("is_demo")
            or parsed.get("analysis_mode") == "demo"
            or "DEMO MODE" in str(parsed.get("tender_summary", ""))
        )
        summaries.append({
            "id": a.id,
            "company_name": a.company_name,
            "tender_filename": a.tender_filename,
            "bid_score": a.bid_score,
            "recommendation": a.recommendation,
            "is_demo": is_demo,
            "analysis_mode": parsed.get("analysis_mode", "demo" if is_demo else "unknown"),
            "model_used": parsed.get("model_used"),
            "created_at": a.created_at.isoformat(),
        })

    return {
        "count": len(summaries),
        "analyses": summaries,
    }


@router.get("/analysis/{analysis_id}")
def get_analysis_by_id(analysis_id: int, db: Session = Depends(get_db)):
    """
    Retrieve a specific analysis by ID, with full detail.

    Args:
        analysis_id: Analysis ID from the database
        db: Database session

    Returns:
        Full analysis result including all findings and checklists

    Raises:
        HTTPException: If analysis not found
    """
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()

    if not analysis:
        raise HTTPException(
            status_code=404,
            detail=f"Analysis with ID {analysis_id} not found"
        )

    # Parse the stored JSON
    result = json.loads(analysis.analysis_json) if analysis.analysis_json else {}

    return {
        "id": analysis.id,
        "company_name": analysis.company_name,
        "tender_filename": analysis.tender_filename,
        "bid_score": analysis.bid_score,
        "recommendation": analysis.recommendation,
        "result": result,
        "created_at": analysis.created_at.isoformat()
    }
