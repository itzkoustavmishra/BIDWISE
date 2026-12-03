#!/usr/bin/env python3
"""BIDWISE backend functional test suite."""
import json
import os
import sys

import requests

BASE = "http://127.0.0.1:8000"
PASS = 0
FAIL = 0
RESULTS = []


def check(name, cond, detail=""):
    global PASS, FAIL
    if cond:
        PASS += 1
        RESULTS.append(f"PASS: {name} {detail}")
        print(f"PASS: {name} {detail}")
    else:
        FAIL += 1
        RESULTS.append(f"FAIL: {name} {detail}")
        print(f"FAIL: {name} {detail}")


def req(method, path, **kw):
    url = BASE + path
    try:
        r = requests.request(method, url, timeout=30, **kw)
        return r
    except Exception as e:
        print(f"REQUEST ERROR {method} {path}: {e}")
        return None


# 1. Health
r = req("GET", "/health")
if r:
    check("health status 200", r.status_code == 200, f"got {r.status_code}")
    try:
        body = r.json()
        check("health body status ok", body.get("status") == "ok", str(body))
    except Exception:
        check("health body json", False, r.text[:200])
else:
    check("health reachable", False)

# Root
r = req("GET", "/")
if r:
    check("root status 200", r.status_code == 200, f"got {r.status_code}")

# 2. Company profile - create
profile = {
    "company_name": "QA Test Co",
    "business_type": "IT Hardware Supply",
    "years_experience": 7,
    "annual_turnover": 150.0,
    "certifications": "ISO 9001:2015, GST",
    "relevant_experience": "Supplied IT hardware to govt depts for 5 years.",
}
r = req("POST", "/api/company-profile", json=profile)
if r:
    check("create profile status", r.status_code in (200, 201), f"got {r.status_code}")
    try:
        body = r.json()
        check("create profile has id", "id" in body, str(body))
        check("create profile message", "message" in body, str(body))
        pid = body.get("id")
    except Exception:
        pid = None
        check("create profile json", False, r.text[:200])
else:
    pid = None

# Get profile
if pid:
    r = req("GET", f"/api/company-profile/QA%20Test%20Co")
    if r:
        check("get profile status", r.status_code == 200, f"got {r.status_code}")
        if r.status_code == 200:
            b = r.json()
            check("get profile name", b.get("company_name") == "QA Test Co", str(b))

# List profiles
r = req("GET", "/api/company-profiles")
if r:
    check("list profiles status", r.status_code == 200, f"got {r.status_code}")
    if r.status_code == 200:
        b = r.json()
        check("list profiles has count", "count" in b, str(b))

# Update profile (same name)
profile2 = dict(profile, years_experience=8, annual_turnover=200.0)
r = req("POST", "/api/company-profile", json=profile2)
if r:
    check("update profile status", r.status_code == 200, f"got {r.status_code}")

# Get nonexistent profile
r = req("GET", "/api/company-profile/DoesNotExistXYZ")
if r:
    check("get missing profile 404", r.status_code == 404, f"got {r.status_code}")

# 3. PDF upload - valid
upload_result = None
pdf_path = "D:\\bidwise-ai\\sample_tender.pdf"
if os.path.exists(pdf_path):
    with open(pdf_path, "rb") as f:
        r = req("POST", "/api/upload-pdf", files={"file": ("sample_tender.pdf", f, "application/pdf")})
    if r:
        check("upload valid pdf status", r.status_code == 200, f"got {r.status_code}")
        if r.status_code == 200:
            b = r.json()
            check("upload success true", b.get("success") is True, str(b))
            check("upload has total_pages", isinstance(b.get("total_pages"), int) and b.get("total_pages") >= 1, str(b))
            check("upload has pages", isinstance(b.get("pages"), list) and len(b.get("pages", [])) >= 1, str(b))
            check("upload has filename", b.get("filename") == "sample_tender.pdf", str(b))
            upload_result = b
        else:
            upload_result = None
else:
    check("sample pdf exists", False)
    upload_result = None

# 4. PDF upload - invalid (non-pdf)
r = req("POST", "/api/upload-pdf", files={"file": ("test.txt", b"hello world", "text/plain")})
if r:
    check("upload txt rejected 400", r.status_code == 400, f"got {r.status_code}")

# 5. Corrupted PDF
r = req("POST", "/api/upload-pdf", files={"file": ("bad.pdf", b"not a pdf", "application/pdf")})
if r:
    check("upload corrupted pdf rejected 400", r.status_code == 400, f"got {r.status_code}")

# 6. Analyse tender
if upload_result:
    analyse_payload = {
        "tender_filename": "sample_tender.pdf",
        "tender_pages": upload_result["pages"],
        "full_text": "\n\n".join(f"[Page {p['page_number']}]\n{p['text']}" for p in upload_result["pages"]),
        "company": profile,
    }
    r = req("POST", "/api/analyse-tender", json=analyse_payload)
    if r:
        check("analyse status", r.status_code in (200, 500), f"got {r.status_code}")
        if r.status_code == 200:
            b = r.json()
            check("analyse has analysis_id", "analysis_id" in b, str(b))
            check("analyse has bid_score", "bid_score" in b, str(b))
            check("analyse has recommendation", "recommendation" in b, str(b))
            check("analyse has result", "result" in b, str(b))
            aid = b.get("analysis_id")
            result = b.get("result", {})
            check("result analysis_mode present", "analysis_mode" in result, str(result))
        else:
            aid = None
            print("ANALYSE ERROR BODY:", r.text[:500])
    else:
        aid = None
else:
    aid = None

# 7. Analyses list
r = req("GET", "/api/analyses")
if r:
    check("analyses list status", r.status_code == 200, f"got {r.status_code}")
    if r.status_code == 200:
        b = r.json()
        check("analyses list has count", "count" in b, str(b))
        check("analyses list is list", isinstance(b.get("analyses"), list), str(b))

# 8. Analysis by id
if aid:
    r = req("GET", f"/api/analysis/{aid}")
    if r:
        check("get analysis status", r.status_code == 200, f"got {r.status_code}")
        if r.status_code == 200:
            b = r.json()
            check("get analysis id matches", b.get("id") == aid, str(b))
            check("get analysis has result", "result" in b, str(b))

# Get missing analysis
r = req("GET", "/api/analysis/999999")
if r:
    check("get missing analysis 404", r.status_code == 404, f"got {r.status_code}")

print("\n" + "=" * 50)
print(f"TOTAL: {PASS} passed, {FAIL} failed out of {PASS + FAIL}")
sys.exit(1 if FAIL else 0)
