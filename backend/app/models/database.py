"""
Database configuration and ORM models.

Uses SQLite as a local file for the MVP.
The SQLAlchemy ORM makes it straightforward to migrate to PostgreSQL
or another database later without rewriting code.
"""
from sqlalchemy import create_engine, Column, Integer, String, Float, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

# Database file location: uses DATABASE_URL env var if set (e.g. PostgreSQL in production),
# otherwise defaults to local SQLite database.db for development.
DATABASE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "database.db")
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATABASE_PATH}")

# Create the database engine
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for ORM models
Base = declarative_base()


class CompanyProfile(Base):
    """
    Stores a company profile submitted by the user.

    Fields match the form in the frontend:
      - company_name, business_type, years_experience
      - annual_turnover, certifications, relevant_experience
    """
    __tablename__ = "company_profiles"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String, nullable=False)
    business_type = Column(String, nullable=False)
    years_experience = Column(Integer, nullable=False)
    annual_turnover = Column(Float, nullable=False)      # In INR lakhs or as entered
    certifications = Column(Text, nullable=True)         # Comma-separated list
    relevant_experience = Column(Text, nullable=True)    # Free text description
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Analysis(Base):
    """
    Stores one tender analysis result.

    Fields:
      - company_name: name the user entered
      - tender_filename: original PDF filename
      - bid_score: 0-100 suitability score
      - recommendation: BID / NO BID / REVIEW
      - analysis_json: full JSON report (eligibility, requirements, comparison)
      - created_at: timestamp
    """
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String, nullable=False)
    tender_filename = Column(String, nullable=False)
    bid_score = Column(Float, nullable=True)
    recommendation = Column(String, nullable=True)  # BID, NO BID, REVIEW
    analysis_json = Column(Text, nullable=True)  # Stored as JSON text
    created_at = Column(DateTime, default=datetime.utcnow)


def init_db():
    """Create all tables. Called once at startup."""
    Base.metadata.create_all(bind=engine)


def get_db():
    """
    Dependency for FastAPI routes.
    Yields a database session and closes it after the request finishes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
