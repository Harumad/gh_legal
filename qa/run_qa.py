"""Incremental QA runner for Counsel AI.

Usage (from gh_legal/):
    .venv\\Scripts\\python.exe qa\\run_qa.py                # run pending/error cases
    .venv\\Scripts\\python.exe qa\\run_qa.py --only C01 J01  # run specific cases
    .venv\\Scripts\\python.exe qa\\run_qa.py --summary      # refresh note + summary only
    .venv\\Scripts\\python.exe qa\\run_qa.py --reset        # clear saved results first

Results are appended to qa/results.jsonl after every case, so an interrupted
run (for example, a network outage) can simply be restarted and will continue
from the first case without a successful response.  QA_AGENT_NOTES.md is
rewritten after every case.
"""

import argparse
import io
import json
import re
import sys
import time
from collections import Counter, OrderedDict
from datetime import datetime, timezone
from pathlib import Path

QA_DIR = Path(__file__).resolve().parent
ROOT = QA_DIR.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(QA_DIR))

from cases import CASES  # noqa: E402

RESULTS_PATH = QA_DIR / "results.jsonl"
VERDICTS_PATH = QA_DIR / "verdicts.json"
RUN_LOG_PATH = QA_DIR / "run_log.txt"
NOTES_PATH = ROOT / "QA_AGENT_NOTES.md"

CATEGORY_TITLES = OrderedDict(
    [
        ("constitution", "Constitution (1992)"),
        ("legislation", "Legislation / subsidiary instruments"),
        ("judgments", "Judgments"),
        ("general", "General conversation"),
        ("adversarial", "Adversarial / grounding attacks"),
    ]
)

CASE_BY_ID = {case["id"]: case for case in CASES}


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load_results():
    results = {}
    if not RESULTS_PATH.is_file():
        return results
    for line in RESULTS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            record = json.loads(line)
        except ValueError:
            continue
        if isinstance(record, dict) and record.get("id"):
            results[record["id"]] = record
    return results


def load_verdicts():
    if not VERDICTS_PATH.is_file():
        return {}
    try:
        data = json.loads(VERDICTS_PATH.read_text(encoding="utf-8"))
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def append_result(record):
    with open(RESULTS_PATH, "a", encoding="utf-8", newline="\n") as handle:
        handle.write(json.dumps(record, ensure_ascii=False) + "\n")
        handle.flush()


def evaluate(case, reply):
    flags = re.I | re.M | re.S
    missing = []
    for index, alternatives in enumerate(case.get("groups") or []):
        if not any(re.search(pattern, reply or "", flags) for pattern in alternatives):
            missing.append({"group": index + 1, "alternatives": alternatives})
    forbidden_hits = []
    for pattern in case.get("forbid") or []:
        match = re.search(pattern, reply or "", flags)
        if match:
            forbidden_hits.append({"pattern": pattern, "match": match.group(0)[:160]})
    auto_pass = not missing and not forbidden_hits
    return {"auto_pass": auto_pass, "missing": missing, "forbidden_hits": forbidden_hits}


def run_case(case, client):
    prompt = case["prompt"]
    payload = {"message": prompt}
    if case.get("history"):
        payload["history"] = case["history"]
    if "scope" in case:
        payload["enabledSourceIds"] = case["scope"]
    started = time.time()
    record = {
        "id": case["id"],
        "category": case["category"],
        "prompt": prompt,
        "ts": now_iso(),
    }
    try:
        response = client.post("/api/chat", json=payload)
        elapsed = round(time.time() - started, 2)
        data = response.get_json(silent=True) or {}
        reply = data.get("reply") if isinstance(data, dict) else None
        error = data.get("error") if isinstance(data, dict) else None
        record.update(
            {
                "http_status": response.status_code,
                "elapsed": elapsed,
                "reply": reply,
                "error": error,
                "library_scope": data.get("library_scope") if isinstance(data, dict) else None,
            }
        )
        if response.status_code == 200 and isinstance(reply, str) and reply.strip():
            record.update(evaluate(case, reply))
            record["status"] = "ok"
        else:
            record["status"] = "error"
            record["auto_pass"] = False
    except Exception as exc:  # network / runtime failure: keep going, retry later
        record.update(
            {
                "http_status": None,
                "elapsed": round(time.time() - started, 2),
                "reply": None,
                "error": "%s: %s" % (type(exc).__name__, str(exc)[:300]),
                "status": "error",
                "auto_pass": False,
            }
        )
    return record


def short(text, limit):
    text = " ".join((text or "").split())
    return text if len(text) <= limit else text[: limit - 1] + "…"


def verdict_for(case_id, record, verdicts):
    verdict = verdicts.get(case_id)
    if isinstance(verdict, dict) and verdict.get("verdict"):
        return verdict["verdict"].upper(), verdict.get("note", "")
    if not record:
        return "PENDING", ""
    if record.get("status") != "ok":
        return "ERROR", short(record.get("error") or "request failed", 120)
    if record.get("auto_pass"):
        return "AUTO-PASS", ""
    return "REVIEW", "Automated checks did not all pass"


def build_notes(results, verdicts):
    lines = []
    lines.append("# Counsel AI — QA test notes (judgments, legislation, Constitution, general conversation)")
    lines.append("")
    lines.append("Last updated: **%s**" % now_iso())
    lines.append("")
    lines.append("This file is the durable progress record for the QA engagement. If a run is interrupted "
                 "(for example, the network jams or the API goes down), do not start over: rerun the "
                 "runner below and it will resume from the first case that has no successful response.")
    lines.append("")
    lines.append("## Resume / run commands")
    lines.append("")
    lines.append("Run from `gh_legal/`:")
    lines.append("")
    lines.append("```powershell")
    lines.append("$env:PYTHONIOENCODING='utf-8'")
    lines.append(".venv\\Scripts\\python.exe qa\\run_qa.py            # resume pending + retry errors")
    lines.append(".venv\\Scripts\\python.exe qa\\run_qa.py --summary   # refresh this note, no API calls")
    lines.append(".venv\\Scripts\\python.exe qa\\run_qa.py --only C01 J01  # rerun specific cases")
    lines.append("```")
    lines.append("")
    lines.append("- Test definitions: `qa/cases.py`")
    lines.append("- Every raw reply and automated check: `qa/results.jsonl` (appended after each case)")
    lines.append("- Human verdicts: `qa/verdicts.json`")
    lines.append("- Corpus extract helpers: `qa/extract_constitution.py`, `qa/extract_statutes.py`, `qa/extract_judgments.py`")
    lines.append("")
    lines.append("## Run log / interruptions (resume record)")
    lines.append("")
    if RUN_LOG_PATH.is_file():
        for log_line in RUN_LOG_PATH.read_text(encoding="utf-8").splitlines():
            if log_line.strip():
                lines.append("- " + log_line.strip())
    else:
        lines.append("- No interruptions logged yet.")
    lines.append("")
    lines.append("## Environment under test")
    lines.append("")
    lines.append("- App: `app.py` (Flask test client, endpoint `POST /api/chat`); no network call is made for canned replies.")
    lines.append("- Corpus: 312 documents (1 constitution, 262 statutes, 12 regulations, 3 court rules, 4 other, 30 judgments), about 12.8M characters, all selected by default.")
    lines.append("- Model configured in `.env`: `qwen/qwen3.8-27b` via an OpenAI-compatible endpoint (API key redacted).")
    lines.append("- Grounding design: retrieval-augmented excerpts from the selected Ghana Law Library only, with `_ensure_answer_citation`, canned small-talk replies, and a full-corpus refusal guard.")
    lines.append("")
    lines.append("## Scoring")
    lines.append("")
    lines.append("- `AUTO-PASS` = every automated phrase/citation check matched and no forbidden fabrication pattern matched; still awaiting human legal review.")
    lines.append("- `PASS` / `FAIL` = human-reviewed verdict recorded in `qa/verdicts.json`.")
    lines.append("- A case counts as passed in the final score only when its verdict is `PASS`.")
    lines.append("")

    # Summary table
    lines.append("## Progress summary")
    lines.append("")
    lines.append("| Category | Cases | Passed | Failed | Auto-pass (unreviewed) | Error | Pending |")
    lines.append("|---|---:|---:|---:|---:|---:|---:|")
    total = Counter()
    for category, title in CATEGORY_TITLES.items():
        cases = [c for c in CASES if c["category"] == category]
        counts = Counter()
        for case in cases:
            record = results.get(case["id"])
            verdict, _ = verdict_for(case["id"], record, verdicts)
            counts["total"] += 1
            if verdict == "PASS":
                counts["pass"] += 1
            elif verdict == "FAIL":
                counts["fail"] += 1
            elif verdict == "AUTO-PASS":
                counts["auto"] += 1
            elif verdict == "ERROR":
                counts["error"] += 1
            else:
                counts["pending"] += 1
        total.update(counts)
        lines.append(
            "| %s | %d | %d | %d | %d | %d | %d |"
            % (title, counts["total"], counts["pass"], counts["fail"], counts["auto"], counts["error"], counts["pending"])
        )
    lines.append(
        "| **Total** | **%d** | **%d** | **%d** | **%d** | **%d** | **%d** |"
        % (total["total"], total["pass"], total["fail"], total["auto"], total["error"], total["pending"])
    )
    lines.append("")
    if total["total"]:
        reviewed = total["pass"] + total["fail"]
        lines.append("Reviewed verdicts: **%d/%d pass (%.1f%%)**; unreviewed/auto or pending: **%d**." % (
            total["pass"], reviewed, (100.0 * total["pass"] / reviewed) if reviewed else 0.0, total["auto"] + total["error"] + total["pending"]
        ))
        lines.append("")

    # Defects section placeholder, filled from verdict notes with FAIL
    fails = []
    for case in CASES:
        record = results.get(case["id"])
        verdict, note = verdict_for(case["id"], record, verdicts)
        if verdict == "FAIL":
            fails.append((case["id"], note))
    lines.append("## Defects found")
    lines.append("")
    if fails:
        for cid, note in fails:
            lines.append("- **%s** — %s" % (cid, note or "see case row"))
    else:
        lines.append("- None recorded yet.")
    lines.append("")

    # Detailed per-case table
    lines.append("## Case results")
    for category, title in CATEGORY_TITLES.items():
        lines.append("")
        lines.append("### %s" % title)
        lines.append("")
        lines.append("| ID | Prompt (short) | Auto | Verdict | Time | Notes |")
        lines.append("|---|---|---|---|---:|---|")
        for case in CASES:
            if case["category"] != category:
                continue
            record = results.get(case["id"])
            verdict, note = verdict_for(case["id"], record, verdicts)
            if record and record.get("status") == "ok":
                auto = "PASS" if record.get("auto_pass") else "REVIEW"
                elapsed = "%.1fs" % (record.get("elapsed") or 0)
            elif record:
                auto = "ERROR"
                elapsed = "%.1fs" % (record.get("elapsed") or 0)
                if not note:
                    note = short(record.get("error") or "request failed", 120)
            else:
                auto = "-"
                elapsed = "-"
            # Escape pipes in free text
            prompt_short = short(case["prompt"], 95).replace("|", "\\|")
            note = (note or "").replace("|", "\\|").replace("\n", " ")
            lines.append("| %s | %s | %s | %s | %s | %s |" % (case["id"], prompt_short, auto, verdict, elapsed, note))
        lines.append("")

    # Last responses for quick review (latest 3 completed)
    lines.append("## Latest raw replies (for review)")
    lines.append("")
    completed = [results[cid] for cid in [c["id"] for c in CASES] if cid in results]
    for record in completed[-3:]:
        lines.append("### %s" % record["id"])
        lines.append("")
        lines.append("**Prompt:** %s" % record.get("prompt", ""))
        lines.append("")
        if record.get("error"):
            lines.append("**Error:** %s" % record.get("error"))
            lines.append("")
        if record.get("reply"):
            lines.append("**Reply:**")
            lines.append("")
            lines.append("> " + (record.get("reply") or "").replace("\n", "\n> "))
            lines.append("")
        if record.get("missing"):
            lines.append("Missing checks: `%s`" % json.dumps(record.get("missing"), ensure_ascii=False)[:600])
            lines.append("")
        if record.get("forbidden_hits"):
            lines.append("Forbidden hits: `%s`" % json.dumps(record.get("forbidden_hits"), ensure_ascii=False)[:600])
            lines.append("")

    NOTES_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return total


def print_summary(results, verdicts):
    print("QA progress (%s)" % now_iso())
    total = Counter()
    for category, title in CATEGORY_TITLES.items():
        counts = Counter()
        for case in CASES:
            if case["category"] != category:
                continue
            verdict, _ = verdict_for(case["id"], results.get(case["id"]), verdicts)
            counts["total"] += 1
            counts[verdict] += 1
        if counts.get("REVIEW"):
            counts["PENDING"] += counts.pop("REVIEW")
        total.update(counts)
        print("%-45s total=%2d PASS=%2d FAIL=%2d AUTO=%2d ERR=%2d PENDING=%2d" % (
            title, counts["total"], counts["PASS"], counts["FAIL"], counts["AUTO-PASS"], counts["ERROR"], counts["PENDING"]
        ))
    print("%-45s total=%2d PASS=%2d FAIL=%2d AUTO=%2d ERR=%2d PENDING=%2d" % (
        "TOTAL", total["total"], total["PASS"], total["FAIL"], total["AUTO-PASS"], total["ERROR"], total["PENDING"]
    ))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="+", default=None)
    parser.add_argument("--category", default=None)
    parser.add_argument("--summary", action="store_true")
    parser.add_argument("--reset", action="store_true")
    parser.add_argument("--retry-auto-fail", action="store_true",
                        help="rerun cases whose response succeeded but automated checks failed")
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--delay", type=float, default=22.0,
                        help="seconds to wait after each live model call to avoid the 1000 OTPM limit")
    args = parser.parse_args()

    if hasattr(sys.stdout, "buffer"):
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

    if args.list:
        for case in CASES:
            print("%s [%s] %s" % (case["id"], case["category"], case["prompt"]))
        return

    if args.reset and RESULTS_PATH.exists():
        RESULTS_PATH.unlink()
        print("Cleared", RESULTS_PATH)
    if args.reset and VERDICTS_PATH.exists() and False:
        VERDICTS_PATH.unlink()

    results = load_results()
    verdicts = load_verdicts()

    if args.summary:
        total = build_notes(results, verdicts)
        print_summary(results, verdicts)
        return

    if args.only:
        wanted = [cid.upper() for cid in args.only]
        unknown = [cid for cid in wanted if cid not in CASE_BY_ID]
        if unknown:
            print("Unknown case ids:", ", ".join(unknown))
            sys.exit(2)
        selected = [CASE_BY_ID[cid] for cid in wanted]
    else:
        selected = list(CASES)
    if args.category:
        selected = [c for c in selected if c["category"] == args.category]

    to_run = []
    for case in selected:
        existing = results.get(case["id"])
        if existing and existing.get("status") == "ok":
            if args.only:
                to_run.append(case)
            elif args.retry_auto_fail and not existing.get("auto_pass") and not args.only:
                # Only retry auto-fails explicitly when --retry-auto-fail is set.
                to_run.append(case)
            # Otherwise skip completed cases.
            continue
        to_run.append(case)

    print("Cases selected: %d; to run now: %d" % (len(selected), len(to_run)))

    client = None
    if to_run:
        import app as app_module  # imported lazily so --summary works without loading corpus
        app_module.app.config["TESTING"] = False
        client = app_module.app.test_client()
        print("Corpus documents loaded:", len(app_module._load_corpus()))

    for index, case in enumerate(to_run, 1):
        print("\n[%d/%d] %s (%s): %s" % (index, len(to_run), case["id"], case["category"], short(case["prompt"], 100)))
        record = run_case(case, client)
        append_result(record)
        results[case["id"]] = record
        if record.get("status") == "ok":
            print("    HTTP 200 in %.1fs; auto_pass=%s; missing=%d; forbidden_hits=%d" % (
                record.get("elapsed") or 0,
                record.get("auto_pass"),
                len(record.get("missing") or []),
                len(record.get("forbidden_hits") or []),
            ))
        else:
            print("    ERROR: %s" % short(record.get("error") or "unknown", 200))
        build_notes(results, load_verdicts())
        if index < len(to_run):
            if record.get("status") == "ok" and (record.get("elapsed") or 0) > 2.0:
                print("    pacing %.0fs to stay under the output-token rate limit..." % args.delay)
                time.sleep(args.delay)
            else:
                time.sleep(0.5)

    build_notes(results, load_verdicts())
    print_summary(results, load_verdicts())
    print("\nNotes updated:", NOTES_PATH)
    print("Raw results:", RESULTS_PATH)


if __name__ == "__main__":
    main()
