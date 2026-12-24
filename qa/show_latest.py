import json
import sys

ids = sys.argv[1:]
latest = {}
for line in open("qa/results.jsonl", encoding="utf-8"):
    r = json.loads(line)
    latest[r["id"]] = r
for cid in ids:
    r = latest.get(cid)
    print("\n" + "=" * 70)
    if not r:
        print(cid, "MISSING")
        continue
    print(cid, "auto", r.get("auto_pass"), "elapsed", r.get("elapsed"))
    print("MISSING:", r.get("missing"), "FORBIDDEN:", r.get("forbidden_hits"))
    print(r.get("reply"))
