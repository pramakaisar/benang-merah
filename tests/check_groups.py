"""Check the grouping on the sample set against what the sample's writer intended.

Each sample entry was written with one idea in mind ("seed"). The pipeline never
sees the seed. This script compares the pipeline's output to it.

This is a sanity check on made-up data, not a measurement of quality on real
entries. The real measurement is core/evaluate_languages.py.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_TO_GROUP = {"reuse": "bring-your-own", "sort": "sort-and-make-value", "adat": "custom-and-shame",
                 "river": "rivers-and-sea", "burn": "stop-burning", "infra": "government-services",
                 "educate": "teach-in-our-language", "tourism": "visitors", "producer": "producers",
                 "cost": "small-sellers", "lone": None}

seeds = {e["id"]: e["seed"] for e in json.loads((ROOT / "data/sample/entries.json").read_text())["entries"]}
out = json.loads((ROOT / "web/data/waste.json").read_text())
flagged = {x for t in out["themes"] for x in t["check"]}
right = wrong_flagged = wrong_silent = held = 0
for e in out["entries"]:
    want, got = SEED_TO_GROUP[seeds[e["id"]]], e["theme"]
    if got == want:
        right += 1
    elif got is None:
        held += 1
    elif e["id"] in flagged:
        wrong_flagged += 1
    else:
        wrong_silent += 1
        print("  placed with confidence, but not where intended:", e["id"], e["title"], "->", got)
n = len(out["entries"])
print(f"{n} entries: {right} placed as intended, {held} held back as lone voices, "
      f"{wrong_flagged} misplaced but flagged for a person, {wrong_silent} misplaced without a flag")
assert right / n >= 0.8 and wrong_silent <= 3

# Which text should the machine read? Compare sorting by the original text alone
# with sorting by the writer's own Indonesian version alone.
import sys
import numpy as np
sys.path.insert(0, str(ROOT / "core"))
import build  # noqa: E402

entries = json.loads((ROOT / "data/sample/entries.json").read_text())["entries"]
themes = json.loads((ROOT / "data/sample/themes.json").read_text())
cache = ROOT / "data/cache/embeddings"
anchors = build.embed([t["description_id"] for t in themes], cache)
for label, field in (("original text only", "text"), ("writer's Indonesian version only", "text_id")):
    vecs = build.embed([e[field] for e in entries], cache)
    mu = np.vstack([vecs, anchors]).mean(0)
    pick = (build.center(vecs, mu) @ build.center(anchors, mu).T).argmax(1)
    scored = [(themes[p]["id"], SEED_TO_GROUP[e["seed"]]) for p, e in zip(pick, entries) if e["seed"] != "lone"]
    print(f"{label}: {sum(a == b for a, b in scored)} of {len(scored)} sorted as intended")
