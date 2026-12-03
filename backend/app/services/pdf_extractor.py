"""
PDF text extraction service.

Uses pdfplumber to extract text while preserving page numbers.
Each page's text is stored separately so the AI can cite page references.
"""
import pdfplumber
from typing import List, Dict
import io


def extract_text_with_pages(pdf_bytes: bytes) -> Dict[str, any]:
    """
    Extracts text from a PDF while tracking which content came from which page.

    Args:
        pdf_bytes: Raw PDF file bytes

    Returns:
        Dict with:
        - full_text: All text concatenated (for AI analysis)
        - pages: List of dicts, each with page_number and text
        - total_pages: Total page count

    Raises:
        ValueError: If PDF cannot be read or is empty
    """
    pages_data = []
    full_text_parts = []

    # Read directly from bytes via BytesIO to avoid temp-file locking issues on Windows.
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        if len(pdf.pages) == 0:
            raise ValueError("PDF has no pages")

        for page_num, page in enumerate(pdf.pages, start=1):
            # Extract text from this page
            page_text = page.extract_text()

            # pdfplumber returns None if the page has no extractable text
            if page_text:
                page_text = page_text.strip()
            else:
                page_text = ""

            # Store this page's data
            pages_data.append({
                "page_number": page_num,
                "text": page_text
            })

            # Add to full text with a page marker
            if page_text:
                full_text_parts.append(f"[Page {page_num}]\n{page_text}")

    # Combine all pages into one full text string
    full_text = "\n\n".join(full_text_parts)

    if not full_text.strip():
        raise ValueError("PDF contains no extractable text")

    return {
        "full_text": full_text,
        "pages": pages_data,
        "total_pages": len(pages_data)
    }


def validate_pdf(pdf_bytes: bytes) -> None:
    """
    Basic validation that the uploaded file is a valid PDF.

    Args:
        pdf_bytes: Raw file bytes

    Raises:
        ValueError: If not a valid PDF
    """
    # PDF files start with %PDF-
    if not pdf_bytes.startswith(b'%PDF-'):
        raise ValueError("File is not a valid PDF")

    # Check minimum size (a valid PDF is at least a few hundred bytes)
    if len(pdf_bytes) < 100:
        raise ValueError("PDF file is too small to be valid")
