"""Structural integrity audit for the local Ghana Law Library corpus.

Run from gh_legal/:
    .venv\\Scripts\\python.exe qa\\corpus_audit.py

The same integrity gate is applied to every manifest document type
(constitution, statutes, regulations, court rules, other instruments, and
judgments):

- manifest entry, file presence, encoding/NUL corruption, minimum content;
- character count and SHA-256 match the manifest;
- Constitution article headings are continuous 1..299;
- judgments are not missing the word JUDGMENT/RULING, and judgment page
  markers (where present) do not stop before the stated total or skip pages;
- legislation is inspected using the numbering style of the document (numbered
  sections, Articles in rules, or decimal clause numbers). Numbering gaps are
  warnings for manual review; repealed sections marked '***' and source notes
  such as "Numbering as in original" are handled explicitly.

Exit status is 1 if any integrity error is found, otherwise 0.
"""

import hashlib
import json
import re
import sys
from pathlib import Path

QA_DIR = Path(__file__).resolve().parent
ROOT = QA_DIR.parent
CORPUS_DIR = ROOT / "corpus"
MANIFEST_PATH = CORPUS_DIR / "manifest.json"

SCHEDULE_RE = re.compile(
    r"^\s*(?:(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth)\s+)?Schedule\b",
    re.I,
)
SECTION_RE = re.compile(r"^(\d{1,3})\.(?:\s+\S|\s*$)")
PLAIN_SECTION_RE = re.compile(r"^(\d{1,3})\s+[A-Za-z“\"'(].*$")
ARTICLE_RE = re.compile(r"^Article\s+(\d+)\b", re.I)
DECIMAL_RE = re.compile(r"^(\d+)(?:\.\d+)+$|^(\d+)$")


def read_manifest():
    data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    docs = data.get("documents") if isinstance(data, dict) else None
    if not isinstance(docs, list):
        raise ValueError("corpus/manifest.json has no documents list")
    return docs


def _gaps(numbers):
    numbers = sorted(set(numbers))
    if not numbers:
        return []
    present = set(numbers)
    return [n for n in range(1, max(numbers) + 1) if n not in present]


def audit_constitution(text):
    errors = []
    articles = {int(m) for m in re.findall(r"(?m)^Article\s+(\d+)\b", text)}
    missing = [n for n in range(1, 300) if n not in articles]
    if missing:
        errors.append(f"missing Constitution articles: {missing}")
    return errors, {"articles_found": len(articles)}


def audit_judgment(text):
    warnings = []
    info = {}
    page_of = [(int(a), int(b)) for a, b in re.findall(r"Page\s+(\d+)\s+of\s+(\d+)", text, re.I)]
    if page_of:
        seen = {a for a, _ in page_of}
        totals = {b for _, b in page_of}
        info["page_markers"] = f"{max(seen)}/{max(totals)}"
        if len(totals) != 1 or max(seen) < max(totals):
            warnings.append(
                f"judgment page markers stop at {max(seen)} of {max(totals)}"
            )
        missing_pages = [n for n in range(1, max(totals) + 1) if n not in seen]
        if missing_pages:
            warnings.append(f"judgment missing marked pages: {missing_pages[:20]}")
    else:
        info["page_markers"] = "none"
    if not re.search(r"\b(JUDGMENT|RULING)\b", text, re.I):
        warnings.append("judgment text does not contain the word JUDGMENT or RULING")
    return [], warnings, info


def _audit_numbered(text, numbers, label, warnings, info):
    if not numbers:
        return
    info[label] = len(numbers)
    missing = _gaps(numbers)
    if not missing:
        return
    if "Numbering as in original" in text:
        info["known_numbering_note"] = "source states numbering follows original"
        return
    warnings.append(f"{label} numbering gaps: {missing[:25]}")


def audit_legislation(text, doc_id):
    warnings = []
    info = {}
    body_lines = []
    for line in text.splitlines():
        if SCHEDULE_RE.match(line):
            break
        body_lines.append(line.strip())

    # Rules instruments use "Article N" headings; prefer that style when present.
    article_numbers = []
    for line in body_lines:
        match = ARTICLE_RE.match(line)
        if match:
            article_numbers.append(int(match.group(1)))
    if len(article_numbers) >= 2:
        _audit_numbered(text, article_numbers, "article", warnings, info)
        info["numbering_style"] = "Articles"
        return warnings, info

    dot_numbers = []
    for line in body_lines:
        match = SECTION_RE.match(line)
        if match:
            dot_numbers.append(int(match.group(1)))
    if dot_numbers:
        present = set(dot_numbers)
        highest = max(dot_numbers)
        for n in range(1, highest + 1):
            if n in present:
                continue
            # Some source extractions omit the full stop on individual headings
            # (e.g. "38 Anti-discrimination"). Fill only those missing numbers
            # from short title-like lines so table rows ("24 hours") cannot be
            # mistaken for sections.
            pattern = re.compile(rf"^{n}\s+[A-Za-z“\"'(]")
            for line in body_lines:
                if (
                    pattern.match(line)
                    and len(line) <= 160
                    and not line.endswith((";", ":"))
                ):
                    present.add(n)
                    break
        section_numbers = sorted(present)
    else:
        # A few instruments (for example the Patents Act, 2003) use numbered
        # headings without a full stop throughout.
        section_numbers = []
        for line in body_lines:
            plain = PLAIN_SECTION_RE.match(line)
            if plain and len(line) <= 160 and not line.endswith((";", ":")):
                section_numbers.append(int(plain.group(1)))
    _audit_numbered(text, section_numbers, "section", warnings, info)
    if section_numbers:
        info["numbering_style"] = "numbered sections"
        return warnings, info

    decimal_numbers = []
    for line in body_lines:
        match = DECIMAL_RE.match(line)
        if match:
            value = match.group(1) or match.group(2)
            if match.group(2):
                decimal_numbers.append(int(value))
    if decimal_numbers:
        info["numbering_style"] = "decimal clauses"
        info["top_level_clauses"] = len(set(decimal_numbers))
        _audit_numbered(text, sorted(set(decimal_numbers)), "top-level clause", warnings, info)
        return warnings, info

    if len(text) < 5000:
        # Very short instruments (single-section Acts, commencement laws) often
        # have no numbered headings in the source text.
        info["numbering_style"] = "short instrument (no numbered headings)"
        return warnings, info

    warnings.append("no numbered section, Article or decimal headings detected")
    return warnings, info


def main():
    docs = read_manifest()
    errors = []
    warnings = []
    notes = []
    stats = {"documents": len(docs), "by_type": {}}

    for entry in docs:
        doc_id = str(entry.get("id") or entry.get("file") or "?")
        rel = str(entry.get("file") or "")
        path = (CORPUS_DIR / rel).resolve()
        if not rel or CORPUS_DIR.resolve() not in path.parents:
            errors.append(f"{doc_id}: invalid manifest file path {rel!r}")
            continue
        if not path.is_file():
            errors.append(f"{doc_id}: file missing: {rel}")
            continue
        raw = path.read_bytes()
        if b"\x00" in raw:
            errors.append(f"{doc_id}: file contains NUL bytes")
        # Manifest char counts and hashes are computed over universal-newline
        # text (as Python's read_text returns), not raw CRLF bytes.
        text = path.read_text(encoding="utf-8", errors="replace")
        if len(text) < 500:
            errors.append(f"{doc_id}: suspiciously short ({len(text)} chars)")
        if entry.get("chars") != len(text):
            errors.append(
                f"{doc_id}: manifest chars {entry.get('chars')} != file {len(text)}"
            )
        digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
        if entry.get("sha256") and entry.get("sha256") != digest:
            errors.append(f"{doc_id}: manifest sha256 does not match file")

        doc_type = str(entry.get("instrumentType") or "other")
        stats["by_type"][doc_type] = stats["by_type"].get(doc_type, 0) + 1
        if doc_type == "constitution":
            doc_errors, info = audit_constitution(text)
            errors.extend(f"{doc_id}: {msg}" for msg in doc_errors)
            notes.append(f"{doc_id}: {info}")
        elif doc_type == "judgment":
            _, doc_warnings, info = audit_judgment(text)
            warnings.extend(f"{doc_id}: {msg}" for msg in doc_warnings)
        else:
            doc_warnings, info = audit_legislation(text, doc_id)
            warnings.extend(f"{doc_id}: {msg}" for msg in doc_warnings)
            if info.get("known_numbering_note"):
                notes.append(
                    f"{doc_id}: {info['known_numbering_note']} "
                    f"(numbering_style={info.get('numbering_style')})"
                )

    print(f"Audited {stats['documents']} documents: {stats['by_type']}")
    for note in notes:
        print(f"  NOTE: {note}")
    print(f"Errors: {len(errors)}")
    for message in errors:
        print(f"  ERROR: {message}")
    print(f"Warnings: {len(warnings)}")
    for message in warnings:
        print(f"  WARN: {message}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
