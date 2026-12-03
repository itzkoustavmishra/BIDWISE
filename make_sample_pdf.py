#!/usr/bin/env python3
"""Create a sample multi-page tender PDF for BIDWISE testing."""
from decimal import Decimal
import io

# Build a minimal but valid multi-page PDF manually using reportlab-like raw PDF.
# Since no PDF lib is installed, we construct a PDF 1.4 file by hand.

def make_pdf(pages_text):
    """pages_text: list of strings, one per page."""
    # PDF object definitions
    objs = []
    def obj(text):
        objs.append(text)
        return len(objs)  # 1-based object number

    # Font object (helvetica)
    f_font = obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

    # Resources per page
    res_id = obj(f"<< /ProcSet [/PDF /Text] /Font << /F1 {f_font} 0 R >> >>")

    page_refs = []
    content_ids = []
    for i, text in enumerate(pages_text):
        # Build content stream: show some text
        # Escape special chars in text for PDF string literal
        esc = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        lines = esc.split("\n")
        ops = ""
        y = 700
        for ln in lines:
            ops += f"BT /F1 12 Tf 50 {y} Td ({ln}) Tj ET\n"
            y -= 20
        content = f"<< /Length {len(ops)} >> stream\n{ops}\nendstream"
        cid = obj(content)
        content_ids.append(cid)
        page = obj(f"<< /Type /Page /Parent {pg_root_id} 0 R /Resources {res_id} 0 R /Contents {cid} 0 R >>")
        page_refs.append(f"{page} 0 R")

    # We need the pages root id, but it references pages. Do two-pass.
    # Rebuild with pages root known.
    pass  # placeholder

# Simpler: build all in one pass with forward reference for pages root handled via object order
def build_pdf(pages_text):
    objs = []
    def o(t):
        objs.append(t)
        return len(objs)

    f_font = o("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    res_id = o(f"<< /ProcSet [/PDF /Text] /Font << /F1 {f_font} 0 R >> >>")

    page_objs = []
    for text in pages_text:
        esc = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        ops = ""
        y = 700
        for ln in esc.split("\n"):
            ops += f"BT /F1 12 Tf 50 {y} Td ({ln}) Tj ET\n"
            y -= 20
        content = f"<< /Length {len(ops)} >> stream\n{ops}\nendstream"
        cid = o(content)
        page_objs.append(o(f"<< /Type /Page /Parent 100 0 R /Resources {res_id} 0 R /Contents {cid} 0 R >>"))

    pages_kids = " ".join(f"{p} 0 R" for p in page_objs)
    root_id = o(f"<< /Type /Pages /Kids [{pages_kids}] /Count {len(page_objs)} >>")

    # fix parent refs: replace 100 0 R with actual root_id
    for i, p in enumerate(page_objs):
        old = f"<< /Type /Page /Parent 100 0 R /Resources {res_id} 0 R /Contents {page_objs and content_ids[i] if False else ''} 0 R >>"
        # rebuild properly
        pass

    # Easier: store content ids separately
    return objs, root_id, res_id

# Let me just do a cleaner implementation
def build_pdf2(pages_text):
    objs = []
    def o(t):
        objs.append(t)
        return len(objs)

    f_font = o("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    res_id = o(f"<< /ProcSet [/PDF /Text] /Font << /F1 {f_font} 0 R >> >>")

    content_ids = []
    page_ids = []
    for text in pages_text:
        esc = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        ops = ""
        y = 700
        for ln in esc.split("\n"):
            ops += f"BT /F1 12 Tf 50 {y} Td ({ln}) Tj ET\n"
            y -= 20
        content = f"<< /Length {len(ops)} >> stream\n{ops}\nendstream"
        cid = o(content)
        content_ids.append(cid)
        page_ids.append(None)  # placeholder

    # We need page objects to reference parent; create pages root first is a forward ref problem.
    # PDF allows forward references in object definitions but not in xref. We'll create pages root
    # object after pages, but pages reference root object number which we can reserve.
    root_objnum = len(objs) + 1  # reserve next object number for pages root
    for i in range(len(page_ids)):
        page_ids[i] = o(f"<< /Type /Page /Parent {root_objnum} 0 R /Resources {res_id} 0 R /Contents {content_ids[i]} 0 R /MediaBox [0 0 612 792] >>")

    root_id = o(f"<< /Type /Pages /Kids [{' '.join(f'{p} 0 R' for p in page_ids)}] /Count {len(page_ids)} >>")
    catalog_id = o(f"<< /Type /Catalog /Pages {root_id} 0 R >>")

    # Build xref
    xref_pos = []
    out = io.BytesIO()
    out.write(b"%PDF-1.4\n")
    for i, t in enumerate(objs, start=1):
        xref_pos.append(out.tell())
        out.write(f"{i} 0 obj\n{t}\nendobj\n".encode("latin-1"))
    xref_start = out.tell()
    out.write(f"xref\n0 {len(objs)+1}\n".encode("ascii"))
    out.write(b"0000000000 65535 f \n")
    for pos in xref_pos:
        out.write(f"{pos:010d} 00000 n \n".encode("ascii"))
    out.write(f"trailer << /Size {len(objs)+1} /Root {catalog_id} 0 R >>\n".encode("ascii"))
    out.write(b"startxref\n")
    out.write(f"{xref_start}\n".encode("ascii"))
    out.write(b"%%EOF\n")
    return out.getvalue()


if __name__ == "__main__":
    page1 = (
        "TENDER DOCUMENT - SUPPLY OF IT HARDWARE\n"
        "Reference No: TND-2024-001\n"
        "Page 1 of 3\n"
        "Eligibility Criteria:\n"
        "1. The bidder must have minimum 5 years of experience in IT hardware supply.\n"
        "2. The bidder must have annual turnover of at least INR 100 lakhs.\n"
        "3. The bidder must possess ISO 9001:2015 certification.\n"
        "4. Earnest Money Deposit (EMD) of INR 50,000 is required.\n"
        "Last date for submission: 15th March 2024.\n"
    )
    page2 = (
        "Scope of Work\n"
        "Supply and installation of 50 desktop computers, 2 servers, and networking equipment.\n"
        "Delivery within 45 days of purchase order.\n"
        "Warranty: 3 years onsite warranty.\n"
        "Technical specifications:\n"
        "- Desktop: Intel Core i5, 16GB RAM, 512GB SSD\n"
        "- Server: Xeon processor, 64GB RAM\n"
    )
    page3 = (
        "Evaluation Criteria\n"
        "Bids will be evaluated on technical compliance (70%) and price (30%).\n"
        "Mandatory documents:\n"
        "- Company registration certificate\n"
        "- GST registration certificate\n"
        "- Audited financial statements for last 3 years\n"
        "- ISO certification copy\n"
        "Contact: procurement@govagency.in\n"
    )

    pdf_bytes = build_pdf2([page1, page2, page3])
    with open("D:\\bidwise-ai\\sample_tender.pdf", "wb") as f:
        f.write(pdf_bytes)
    print(f"Wrote sample_tender.pdf ({len(pdf_bytes)} bytes)")
