"""Extract and render representative generated PDFs for visual validation."""
import json
from pathlib import Path
import subprocess
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
destination = root / "tmp" / "pdfs"
destination.mkdir(parents=True, exist_ok=True)
results = []
for company in ("Insi", "CWI_Software", "CI_T", "SAP"):
    files = sorted((root / "pdfs" / company).glob("validation-*/*.pdf"))
    if not files:
        continue
    source = files[-1]
    document = PdfReader(source)
    metadata = json.loads(source.with_suffix(".json").read_text(encoding="utf-8"))
    text = "\n".join(page.extract_text() or "" for page in document.pages)
    assert metadata["originalUrl"] in text.replace("\n", ""), source
    assert metadata["collectedAtLocal"] in text, source
    assert len(text) > 500, source
    images = []
    subprocess.run(["pdftoppm", "-f", "1", "-l", "3", "-scale-to", "1000", "-png", str(source), str(destination / company)], check=True)
    images = [str(image) for image in sorted(destination.glob(f"{company}-*.png"))]
    results.append({"company": company, "pdf": str(source), "pages": len(document.pages),
                    "characters": len(text), "images": images})
print(json.dumps(results, ensure_ascii=False))
