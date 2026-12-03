"""
PDF upload and text extraction endpoint.

Receives a tender PDF, validates it, extracts text with page numbers,
and returns the structured data to the frontend.
"""
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.pdf_extractor import extract_text_with_pages, validate_pdf

router = APIRouter(prefix="/api", tags=["upload"])

# Maximum uploaded file size (20 MB) to protect against denial-of-service via
# excessively large uploads on a public deployment.
MAX_FILE_SIZE = 20 * 1024 * 1024


@router.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Upload a tender PDF and extract text with page numbers.

    The file is validated as a PDF, then text is extracted while
    preserving which content came from which page.

    Args:
        file: The uploaded PDF file

    Returns:
        JSON with:
        - filename: Original filename
        - total_pages: Number of pages
        - full_text: All extracted text (truncated preview)
        - pages: List of {page_number, text} for each page
        - success: True

    Raises:
        HTTPException: If the file is invalid or extraction fails
    """
    # Check file is a PDF by extension
    if not file.filename or not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are accepted"
        )

    # Read file bytes
    try:
        pdf_bytes = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to read uploaded file: {str(e)}"
        )

    # Enforce maximum file size
    if len(pdf_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is {MAX_FILE_SIZE // (1024 * 1024)} MB."
        )

    # Validate it's actually a PDF
    try:
        validate_pdf(pdf_bytes)
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    # Extract text with page numbers
    try:
        extraction_result = extract_text_with_pages(pdf_bytes)
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=f"PDF extraction failed: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error during extraction: {str(e)}"
        )

    # Return structured result
    # Note: We return the full pages array so the frontend can pass it to the AI analysis
    return {
        "success": True,
        "filename": file.filename,
        "total_pages": extraction_result["total_pages"],
        "full_text": extraction_result["full_text"][:500] + "..." if len(extraction_result["full_text"]) > 500 else extraction_result["full_text"],  # Preview only
        "pages": extraction_result["pages"],
        "message": f"Successfully extracted text from {extraction_result['total_pages']} pages"
    }
