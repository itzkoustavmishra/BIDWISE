"""
Company profile endpoints.

Accepts a company profile from the frontend and stores it in the database.
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.models.database import CompanyProfile, get_db
from typing import Optional

router = APIRouter(prefix="/api", tags=["profile"])


class CompanyProfileCreate(BaseModel):
    """
    Schema for creating a new company profile.
    Matches the form fields the user fills in.
    """
    company_name: str = Field(..., min_length=1, max_length=200)
    business_type: str = Field(..., min_length=1, max_length=200)
    years_experience: int = Field(..., ge=0, le=200)
    annual_turnover: float = Field(..., ge=0)
    certifications: Optional[str] = Field(None, max_length=1000)
    relevant_experience: Optional[str] = Field(None, max_length=5000)


class CompanyProfileResponse(BaseModel):
    """Response after saving a profile."""
    id: int
    company_name: str
    message: str

    class Config:
        from_attributes = True


@router.post("/company-profile", response_model=CompanyProfileResponse)
def create_company_profile(
    profile: CompanyProfileCreate,
    db: Session = Depends(get_db)
):
    """
    Save a company profile to the database.

    If a profile with the same company name already exists,
    it updates that record instead of creating a new one.

    Args:
        profile: Company profile data from the frontend
        db: Database session

    Returns:
        JSON with the saved profile ID and confirmation message
    """
    company_name = profile.company_name.strip()
    if not company_name:
        raise HTTPException(status_code=400, detail="Company name cannot be blank")

    # Check if a profile with this company name already exists
    existing = db.query(CompanyProfile).filter(
        CompanyProfile.company_name == company_name
    ).first()

    if existing:
        # Update the existing profile
        existing.business_type = profile.business_type.strip()
        existing.years_experience = profile.years_experience
        existing.annual_turnover = profile.annual_turnover
        existing.certifications = profile.certifications
        existing.relevant_experience = profile.relevant_experience
        db.commit()
        db.refresh(existing)

        return CompanyProfileResponse(
            id=existing.id,
            company_name=existing.company_name,
            message=f"Profile for {existing.company_name} updated successfully"
        )
    else:
        # Create a new profile
        new_profile = CompanyProfile(
            company_name=company_name,
            business_type=profile.business_type.strip(),
            years_experience=profile.years_experience,
            annual_turnover=profile.annual_turnover,
            certifications=profile.certifications,
            relevant_experience=profile.relevant_experience
        )
        db.add(new_profile)
        db.commit()
        db.refresh(new_profile)

        return CompanyProfileResponse(
            id=new_profile.id,
            company_name=new_profile.company_name,
            message=f"Profile for {new_profile.company_name} created successfully"
        )


@router.get("/company-profiles")
def list_company_profiles(db: Session = Depends(get_db)):
    """
    List all saved company profiles (most recently updated first).
    """
    profiles = db.query(CompanyProfile).order_by(CompanyProfile.updated_at.desc()).all()
    return {
        "count": len(profiles),
        "profiles": [
            {
                "id": p.id,
                "company_name": p.company_name,
                "business_type": p.business_type,
                "years_experience": p.years_experience,
                "annual_turnover": p.annual_turnover,
                "certifications": p.certifications or "",
                "relevant_experience": p.relevant_experience or "",
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "updated_at": p.updated_at.isoformat() if p.updated_at else None,
            }
            for p in profiles
        ],
    }


@router.get("/company-profile/{company_name}")
def get_company_profile(company_name: str, db: Session = Depends(get_db)):
    """
    Retrieve a saved company profile by name.

    Args:
        company_name: Company name to look up
        db: Database session

    Returns:
        The company profile data

    Raises:
        HTTPException: If no profile found with that name
    """
    profile = db.query(CompanyProfile).filter(
        CompanyProfile.company_name == company_name
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail=f"No profile found for company: {company_name}"
        )

    return {
        "id": profile.id,
        "company_name": profile.company_name,
        "business_type": profile.business_type,
        "years_experience": profile.years_experience,
        "annual_turnover": profile.annual_turnover,
        "certifications": profile.certifications,
        "relevant_experience": profile.relevant_experience,
        "created_at": profile.created_at.isoformat(),
        "updated_at": profile.updated_at.isoformat()
    }
