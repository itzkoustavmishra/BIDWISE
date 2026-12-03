import requests
import os

BASE = "http://127.0.0.1:8000"
pdf_path = "D:\\bidwise-ai\\sample_tender.pdf"
print("pdf exists:", os.path.exists(pdf_path))

with open(pdf_path, "rb") as f:
    r = requests.post(BASE + "/api/upload-pdf", files={"file": ("sample_tender.pdf", f, "application/pdf")}, timeout=30)
print("STATUS:", r.status_code)
print("BODY:", r.text[:1000])
