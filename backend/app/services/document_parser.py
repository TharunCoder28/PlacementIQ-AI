import io
import fitz  # PyMuPDF
from docx import Document

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}
MAX_SIZE_BYTES = 10 * 1024 * 1024


def extract_text_from_upload(filename: str, raw_bytes: bytes) -> tuple[str, str]:
    lower = filename.lower()
    if len(raw_bytes) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > MAX_SIZE_BYTES:
        raise ValueError("File exceeds 10 MB limit.")

    if lower.endswith(".pdf"):
        if not raw_bytes[:5].startswith(b"%PDF-"):
            raise ValueError("Invalid PDF signature.")
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        pages = [page.get_text("text") for page in doc]
        text = "\n".join(pages).strip()
        if len(text) < 20:
            raise ValueError("No readable text extracted from PDF.")
        return text, "pdf"

    if lower.endswith(".docx"):
        if not raw_bytes[:2] == b"PK":
            raise ValueError("Invalid DOCX signature.")
        document = Document(io.BytesIO(raw_bytes))
        paragraphs = [p.text for p in document.paragraphs if p.text.strip()]
        text = "\n".join(paragraphs).strip()
        if len(text) < 20:
            raise ValueError("No readable text extracted from DOCX.")
        return text, "docx"

    if lower.endswith(".txt") or lower.endswith(".md"):
        return raw_bytes.decode("utf-8", errors="ignore").strip(), "text"

    raise ValueError("Unsupported file extension. Upload PDF or DOCX.")
