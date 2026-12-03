"""
AI analysis service using Google Gemini API, with clearly labelled demo fallback.

Security: The API key is loaded from environment variables only.
It is NEVER sent to the frontend or included in error messages.
"""
import json
import os
from typing import Any, Dict, List, Optional

from google import genai
from google.genai import types

# Ordered fallback list of Gemini models verified against the Gemini API.
# Override primary choice via GEMINI_MODEL in backend/.env.
DEFAULT_MODELS: List[str] = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
]


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "your_gemini_api_key_here":
        raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")
    return genai.Client(api_key=api_key)


def _get_model_candidates() -> List[str]:
    configured = os.getenv("GEMINI_MODEL", "").strip()
    candidates = [configured] + DEFAULT_MODELS if configured else list(DEFAULT_MODELS)
    # Deduplicate while preserving order
    seen = set()
    ordered: List[str] = []
    for model in candidates:
        if model and model not in seen:
            seen.add(model)
            ordered.append(model)
    return ordered


def _build_prompt(tender_text: str, company: Dict[str, Any]) -> str:
    certs = company.get("certifications") or "None specified"
    exp = company.get("relevant_experience") or "Not provided"
    name = company.get("company_name", "")
    btype = company.get("business_type", "")
    yrs = company.get("years_experience", 0)
    turn = company.get("annual_turnover", 0)

    header = (
        "You are an expert tender analyst.\n\n"
        "COMPANY PROFILE:\n"
        f"- Name: {name}\n"
        f"- Business Type: {btype}\n"
        f"- Years: {yrs}\n"
        f"- Turnover: {turn} lakhs INR\n"
        f"- Certifications: {certs}\n"
        f"- Experience: {exp}\n\n"
        "TENDER DOCUMENT:\n"
    )
    footer = (
        "\n\nINSTRUCTIONS:\n"
        "1. Extract all requirements, eligibility criteria, deadlines, and mandatory documents.\n"
        "2. Compare each requirement against the company profile.\n"
        "3. Use the [Page N] markers in the tender text for page citations.\n"
        "4. Only report requirements explicitly stated in the tender text. Do NOT invent requirements, quotes, or page numbers.\n"
        "5. Include a direct short quote or grounded paraphrase from the tender in evidence_from_tender.\n"
        "6. If a page number is not explicitly known from a [Page N] marker, use [] for page_references or null for page_reference.\n"
        "7. Mark each finding status strictly as: MET, NOT_MET, or NEEDS_VERIFICATION.\n\n"
        "SCORING:\n"
        "- Start at 100.\n"
        "- Deduct 15 for each critical NOT_MET (eligibility/financial/disqualification).\n"
        "- Deduct 5 for each non-critical NOT_MET.\n"
        "- Deduct 3 for each NEEDS_VERIFICATION.\n"
        "- Clamp score between 0 and 100.\n"
        "- Recommendation: BID if score >= 65, REVIEW if 40-64, NO_BID if < 40.\n\n"
        "Respond ONLY with valid JSON (no markdown fences, no extra commentary):\n"
        '{"tender_summary":"...","findings":[{"category":"ELIGIBILITY","requirement":"...","status":"MET","evidence_from_tender":"...","page_references":[1],"company_position":"...","is_critical":true}],"risk_warnings":[{"warning":"...","severity":"HIGH","page_references":[1]}],"document_checklist":[{"document":"...","mandatory":true,"page_reference":1}],"deadlines":[{"event":"...","date":"...","page_reference":1}],"bid_score":72,"recommendation":"BID","recommendation_reasons":["Reason 1"],"disclaimer":"Advisory only. Final eligibility determination rests with the tendering authority."}'
    )
    return header + tender_text + footer


def _strip_code_fences(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


def _valid_page_list(pages: Any, total_pages: int) -> List[int]:
    if not isinstance(pages, list):
        return []
    valid: List[int] = []
    for p in pages:
        if isinstance(p, int) and not isinstance(p, bool):
            if p >= 1 and (total_pages == 0 or p <= total_pages):
                if p not in valid:
                    valid.append(p)
    return valid


def _valid_single_page(page: Any, total_pages: int) -> Optional[int]:
    if isinstance(page, int) and not isinstance(page, bool):
        if page >= 1 and (total_pages == 0 or page <= total_pages):
            return page
    return None


def _sanitize_analysis_result(
    result: Dict[str, Any],
    total_pages: int,
    model_used: str,
) -> Dict[str, Any]:
    for key in ("findings", "bid_score", "recommendation", "document_checklist"):
        if key not in result:
            raise ValueError(f"Missing required key in AI response: {key}")

    findings = result.get("findings") if isinstance(result.get("findings"), list) else []
    cleaned_findings = []
    for f in findings:
        if not isinstance(f, dict):
            continue
        status = str(f.get("status", "NEEDS_VERIFICATION")).upper()
        if status not in ("MET", "NOT_MET", "NEEDS_VERIFICATION"):
            status = "NEEDS_VERIFICATION"
        cleaned_findings.append({
            "category": str(f.get("category", "GENERAL")).upper(),
            "requirement": str(f.get("requirement", "")).strip(),
            "status": status,
            "evidence_from_tender": str(f.get("evidence_from_tender", "")).strip(),
            "page_references": _valid_page_list(f.get("page_references"), total_pages),
            "company_position": str(f.get("company_position", "")).strip(),
            "is_critical": bool(f.get("is_critical", False)),
        })

    risks = result.get("risk_warnings") if isinstance(result.get("risk_warnings"), list) else []
    cleaned_risks = []
    for w in risks:
        if not isinstance(w, dict):
            continue
        sev = str(w.get("severity", "MEDIUM")).upper()
        if sev not in ("HIGH", "MEDIUM", "LOW"):
            sev = "MEDIUM"
        cleaned_risks.append({
            "warning": str(w.get("warning", "")).strip(),
            "severity": sev,
            "page_references": _valid_page_list(w.get("page_references"), total_pages),
        })

    checklist = result.get("document_checklist") if isinstance(result.get("document_checklist"), list) else []
    cleaned_checklist = []
    for d in checklist:
        if not isinstance(d, dict):
            continue
        cleaned_checklist.append({
            "document": str(d.get("document", "")).strip(),
            "mandatory": bool(d.get("mandatory", True)),
            "page_reference": _valid_single_page(d.get("page_reference"), total_pages),
        })

    deadlines = result.get("deadlines") if isinstance(result.get("deadlines"), list) else []
    cleaned_deadlines = []
    for dl in deadlines:
        if not isinstance(dl, dict):
            continue
        cleaned_deadlines.append({
            "event": str(dl.get("event", "")).strip(),
            "date": str(dl.get("date", "")).strip(),
            "page_reference": _valid_single_page(dl.get("page_reference"), total_pages),
        })

    try:
        score = float(result.get("bid_score", 0))
    except (TypeError, ValueError):
        score = 0.0
    score = max(0.0, min(100.0, score))

    rec = str(result.get("recommendation", "REVIEW")).upper().replace(" ", "_")
    if rec not in ("BID", "REVIEW", "NO_BID"):
        rec = "BID" if score >= 65 else ("REVIEW" if score >= 40 else "NO_BID")

    reasons = result.get("recommendation_reasons")
    if not isinstance(reasons, list):
        reasons = []

    return {
        "tender_summary": str(result.get("tender_summary", "")).strip(),
        "findings": cleaned_findings,
        "risk_warnings": cleaned_risks,
        "document_checklist": cleaned_checklist,
        "deadlines": cleaned_deadlines,
        "bid_score": score,
        "recommendation": rec,
        "recommendation_reasons": [str(r) for r in reasons],
        "disclaimer": str(
            result.get(
                "disclaimer",
                "Advisory only. Final eligibility determination rests with the tendering authority.",
            )
        ),
        "analysis_mode": "live_ai",
        "is_demo": False,
        "model_used": model_used,
        "demo_reason": None,
    }


def _sanitize_error_reason(err: Exception) -> str:
    msg = str(err).strip()
    if len(msg) > 180:
        msg = msg[:177] + "..."
    return f"{type(err).__name__}: {msg}" if msg else type(err).__name__


def _demo(company: Dict[str, Any], reason: str) -> Dict[str, Any]:
    """
    Simulated Demo Mode fallback used only when Gemini API is unavailable.
    Never invents PDF page numbers or pretends simulated output came from live AI.
    """
    yrs = company.get("years_experience", 0)
    turn = company.get("annual_turnover", 0)
    certs = company.get("certifications") or "Not specified"
    name = company.get("company_name") or "Company"

    exp_ok = yrs >= 5
    fin_ok = turn >= 100
    score = 100 - (0 if exp_ok else 15) - (0 if fin_ok else 15) - 3
    rec = "BID" if score >= 65 else ("REVIEW" if score >= 40 else "NO_BID")

    return {
        "tender_summary": (
            "SIMULATED DEMO MODE: Live Gemini AI was unavailable, so this report is a simulated "
            "profile check rather than an AI reading of your uploaded PDF. Configure a valid "
            "GEMINI_API_KEY in backend/.env to run live tender analysis."
        ),
        "findings": [
            {
                "category": "EXPERIENCE",
                "requirement": "[SIMULATED DEMO] Illustrative check: 5+ years experience benchmark",
                "status": "MET" if exp_ok else "NOT_MET",
                "evidence_from_tender": (
                    "Simulated placeholder (not extracted from your uploaded PDF — live AI was unavailable)."
                ),
                "page_references": [],
                "company_position": f"{name} reports {yrs} years of experience.",
                "is_critical": True,
            },
            {
                "category": "FINANCIAL",
                "requirement": "[SIMULATED DEMO] Illustrative check: INR 100 lakhs annual turnover benchmark",
                "status": "MET" if fin_ok else "NOT_MET",
                "evidence_from_tender": (
                    "Simulated placeholder (not extracted from your uploaded PDF — live AI was unavailable)."
                ),
                "page_references": [],
                "company_position": f"Reported annual turnover: INR {turn} lakhs.",
                "is_critical": True,
            },
            {
                "category": "DOCUMENT",
                "requirement": "[SIMULATED DEMO] Illustrative check: Quality / statutory certifications",
                "status": "NEEDS_VERIFICATION",
                "evidence_from_tender": (
                    "Simulated placeholder (not extracted from your uploaded PDF — live AI was unavailable)."
                ),
                "page_references": [],
                "company_position": f"Certifications listed: {certs}",
                "is_critical": False,
            },
        ],
        "risk_warnings": [
            {
                "warning": (
                    "SIMULATED DEMO MODE ACTIVE: These findings are not live AI analysis of your PDF. "
                    f"Fallback reason: {reason}"
                ),
                "severity": "HIGH",
                "page_references": [],
            }
        ],
        "document_checklist": [
            {
                "document": "[SIMULATED DEMO] Business Registration & Tax Certificates (verify against actual PDF)",
                "mandatory": True,
                "page_reference": None,
            },
            {
                "document": "[SIMULATED DEMO] Audited Financial Statements (verify against actual PDF)",
                "mandatory": True,
                "page_reference": None,
            },
            {
                "document": "[SIMULATED DEMO] Past Project Completion Certificates (verify against actual PDF)",
                "mandatory": True,
                "page_reference": None,
            },
        ],
        "deadlines": [],
        "bid_score": score,
        "recommendation": rec,
        "recommendation_reasons": [
            "Simulated Demo Mode active — score reflects placeholder heuristics against your profile only.",
            f"Reported experience: {yrs} yrs (simulated 5-yr benchmark {'met' if exp_ok else 'not met'})",
            f"Reported turnover: INR {turn}L (simulated 100L benchmark {'met' if fin_ok else 'not met'})",
        ],
        "disclaimer": (
            "SIMULATED DEMO OUTPUT — NOT LIVE AI. Add a valid GEMINI_API_KEY in backend/.env "
            "and retry when Gemini is reachable for real PDF-grounded analysis."
        ),
        "analysis_mode": "demo",
        "is_demo": True,
        "model_used": None,
        "demo_reason": reason,
    }


def analyse_tender(
    tender_pages: List[Dict[str, Any]],
    full_text: str,
    company: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Analyse extracted tender text against a company profile using Gemini.
    Falls back to clearly labelled Simulated Demo Mode only if Gemini cannot be reached or fails.
    """
    total_pages = len(tender_pages) if isinstance(tender_pages, list) else 0

    try:
        client = _get_client()
    except Exception as e:
        reason = _sanitize_error_reason(e)
        print(f"[BIDWISE] Gemini client unavailable -> demo mode: {reason}")
        return _demo(company, reason)

    prompt = _build_prompt(full_text, company)
    last_error: Optional[Exception] = None

    for model_name in _get_model_candidates():
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.1,
                    max_output_tokens=8192,
                    response_mime_type="application/json",
                ),
            )
            raw = _strip_code_fences(response.text or "")
            parsed = json.loads(raw)
            return _sanitize_analysis_result(parsed, total_pages=total_pages, model_used=model_name)
        except Exception as e:
            last_error = e
            print(f"[BIDWISE] Gemini model '{model_name}' failed: {_sanitize_error_reason(e)}")

    reason = _sanitize_error_reason(last_error) if last_error else "All configured Gemini models failed"
    print(f"[BIDWISE] All Gemini models unavailable -> demo mode: {reason}")
    return _demo(company, reason)
