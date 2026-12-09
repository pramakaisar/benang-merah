"""Write the small summary of the fine-tuning runs that the demo page shows.

Usage: python core/export_finetune.py   (reads data/finetune_eval.json, writes web/data/finetune.json)
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["balinese", "banjarese", "buginese", "javanese"]


def to_ind(run):
    return {l: run["test"]["pairs"][l]["indonesian"] for l in LANGS}


def main():
    runs = json.loads((ROOT / "data/finetune_eval.json").read_text())["runs"]
    ref = json.loads((ROOT / "data/language_eval.json").read_text())
    main_runs = [runs[k] for k in sorted(runs) if k.startswith("main-seed")]
    held = [runs[k] for k in sorted(runs) if k.startswith("no-buginese-seed")]
    mean = lambda xs: sum(xs) / len(xs)
    out = {
        "model": runs["baseline"]["config"]["base_model"],
        "test_sentences": runs["baseline"]["test"]["n"],
        "before": to_ind(runs["baseline"]),
        "after": {l: mean([to_ind(r)[l] for r in main_runs]) for l in LANGS},
        "after_bugis_seeds": [to_ind(r)["buginese"] for r in main_runs],
        "minutes": round(mean([r["seconds_training"] for r in main_runs]) / 60),
        "pairs_per_language": 500,
        "held_out_bugis": [to_ind(r)["buginese"] for r in held],
        "curve": [{"pairs": 0, "bugis": to_ind(runs["baseline"])["buginese"], "balinese": to_ind(runs["baseline"])["balinese"]}]
        + [{"pairs": n, "bugis": to_ind(runs[f"bug-only-{n}"])["buginese"], "balinese": to_ind(runs[f"bug-only-{n}"])["balinese"]}
           for n in (50, 100, 250, 500) if f"bug-only-{n}" in runs],
        "bigger_models": {"BGE-M3": ref["BAAI/bge-m3"]["pairs"]["buginese"]["indonesian"],
                          "LaBSE": ref["sentence-transformers/LaBSE"]["pairs"]["buginese"]["indonesian"]},
    }
    extra = ROOT / "data/finetune_sample_check.json"
    if extra.exists():
        out["sample_check"] = json.loads(extra.read_text())
    (ROOT / "web/data/finetune.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
