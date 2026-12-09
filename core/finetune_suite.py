"""Run the whole fine-tuning experiment and write data/finetune_eval.json.

Each run is one call of core/finetune.py. Runs already in the results file are
skipped, so this script can be stopped and started again.

  baseline          the untouched model on the same test set
  main-seed0..2     trained on Balinese, Buginese, Banjarese, Javanese (500 sentences each)
  no-buginese-*     trained on Balinese, Banjarese, Javanese only, then tested on Buginese
  bug-only-N        trained on N Buginese sentences and nothing else (N = 50, 100, 250, 500)
  bug-N-plus-others trained on N Buginese sentences plus the other three languages in full
  pairs-indonesian  like main-seed0, but only local with Indonesian pairs (no local with local)

Usage:
  python core/finetune_suite.py                 run what is missing, then write the summary
  python core/finetune_suite.py --summary-only  only rebuild the summary from finished runs
  python core/finetune_suite.py --only main     run only names that contain "main"
"""
import argparse
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "core"))
from finetune import BASE_MODEL, LANGS, OUT_PATH, TARGETS, check_splits  # noqa: E402

OTHERS = "balinese,banjarese,javanese"
MAIN_EPOCHS = 2
# name, extra flags. Order is priority: the most important runs go first.
RUNS = [
    ("baseline", ["--epochs", "0"]),
    ("main-seed0", ["--seed", "0", "--epochs", str(MAIN_EPOCHS), "--save"]),
    ("no-buginese-seed0", ["--seed", "0", "--epochs", str(MAIN_EPOCHS), "--train-langs", OTHERS, "--save"]),
    ("bug-only-500", ["--train-langs", "buginese", "--epochs", "3"]),
    ("bug-only-250", ["--train-langs", "buginese", "--subset", "buginese=250", "--epochs", "4"]),
    ("bug-only-100", ["--train-langs", "buginese", "--subset", "buginese=100", "--epochs", "8"]),
    ("bug-only-50", ["--train-langs", "buginese", "--subset", "buginese=50", "--epochs", "12"]),
    ("main-seed1", ["--seed", "1", "--epochs", str(MAIN_EPOCHS), "--save"]),
    ("main-seed2", ["--seed", "2", "--epochs", str(MAIN_EPOCHS), "--save"]),
    ("bug-50-plus-others", ["--subset", "buginese=50", "--epochs", str(MAIN_EPOCHS)]),
    ("bug-100-plus-others", ["--subset", "buginese=100", "--epochs", str(MAIN_EPOCHS)]),
    ("bug-250-plus-others", ["--subset", "buginese=250", "--epochs", str(MAIN_EPOCHS)]),
    ("no-buginese-seed1", ["--seed", "1", "--epochs", str(MAIN_EPOCHS), "--train-langs", OTHERS]),
    ("no-buginese-seed2", ["--seed", "2", "--epochs", str(MAIN_EPOCHS), "--train-langs", OTHERS]),
    ("pairs-indonesian", ["--seed", "0", "--epochs", str(MAIN_EPOCHS), "--pairs", "indonesian"]),
]


def finished():
    return json.loads(OUT_PATH.read_text()).get("runs", {}) if OUT_PATH.exists() else {}


def run_one(name, flags, threads):
    log = ROOT / "data/cache/finetune_logs" / f"{name}.log"
    log.parent.mkdir(parents=True, exist_ok=True)
    cmd = [sys.executable, "-u", str(ROOT / "core/finetune.py"), "--name", name, "--threads", str(threads)] + flags
    print("start", name, flush=True)
    t0 = time.time()
    with open(log, "w") as f:
        code = subprocess.call(cmd, stdout=f, stderr=subprocess.STDOUT, env={**os.environ, "MALLOC_ARENA_MAX": "2"})
    print("done " if code == 0 else "FAILED", name, f"{time.time() - t0:.0f}s", flush=True)


def spread(values):
    return {"mean": round(float(np.mean(values)), 4), "min": round(float(min(values)), 4),
            "max": round(float(max(values)), 4), "runs": len(values)}


def over_seeds(runs, prefix):
    names = sorted(n for n in runs if n.startswith(prefix))
    if not names:
        return None
    out = {"runs": names, "pairs": {}, "summary": {}}
    for a in LANGS:
        out["pairs"][a] = {b: spread([runs[n]["test"]["pairs"][a][b] for n in names]) for b in LANGS if b != a}
    for k in runs[names[0]]["test"]["summary"]:
        out["summary"][k] = spread([runs[n]["test"]["summary"][k] for n in names])
    return out


def summary():
    data = json.loads(OUT_PATH.read_text())
    runs = data["runs"]
    ref = json.loads((ROOT / "data/language_eval.json").read_text())
    base = runs["baseline"]["test"]

    def bug(name):
        r = runs.get(name)
        return None if r is None else {
            "buginese_to_indonesian": r["test"]["pairs"]["buginese"]["indonesian"],
            "indonesian_to_buginese": r["test"]["pairs"]["indonesian"]["buginese"],
            "mean_buginese_any_direction": r["test"]["summary"]["mean_buginese_any_direction"],
            "kept_step": r["kept"].get("step", 0), "steps": r["steps"],
            "seconds_total": r["seconds_total"]}

    main, held = over_seeds(runs, "main-seed"), over_seeds(runs, "no-buginese-seed")
    s = {
        "baseline": {"pairs": base["pairs"], "summary": base["summary"],
                     "reproduces_language_eval_json": base["pairs"] == {
                         a: {b: ref[BASE_MODEL]["pairs"][a][b] for b in LANGS if b != a} for a in LANGS}},
        "main_all_four_languages": main,
        "held_out_no_buginese": held,
        "buginese_data_size": {
            "note": "top-1 on the 400 test sentences. One training seed per row. Smaller sets are nested "
                    "inside larger ones.",
            "buginese_only": {str(n): bug(f"bug-only-{n}") for n in (50, 100, 250, 500)},
            "buginese_plus_other_three_languages": {
                "0": held["summary"] if held else None,
                **{str(n): bug(f"bug-{n}-plus-others") for n in (50, 100, 250)},
                "500": main["summary"] if main else None},
        },
        "pairs_ablation": {"local_with_indonesian_only_seed0": (runs.get("pairs-indonesian") or {}).get("test"),
                           "local_with_indonesian_and_local_with_local_seed0": (runs.get("main-seed0") or {}).get("test")},
        "reference_from_language_eval_json": {
            name: {"pairs": {a: {b: ref[name]["pairs"][a][b] for b in LANGS if b != a} for a in LANGS}}
            for name in ("letters-only baseline", "sentence-transformers/LaBSE", "BAAI/bge-m3") if name in ref},
    }
    from finetune import summarize
    for v in s["reference_from_language_eval_json"].values():
        v["summary"] = summarize(v["pairs"])
    data["summary"] = s
    data["split_check"] = check_splits()
    data["about"] = {
        "what": "Fine-tuning multilingual-e5-small on NusaX parallel sentences. See docs/finetune.md.",
        "base_model": BASE_MODEL,
        "metric": "top-1 retrieval among the 400 NusaX test sentences, same code as core/evaluate_languages.py",
        "train_valid_test_rows": data["split_check"]["rows"],
        "target_languages": TARGETS,
        "other_nusax_languages_used_for_training": "none",
        "learning_rate_choice": "5e-5 was picked over 2e-5 in a short trial that looked at VALID only",
        "seconds_all_runs_added_up": int(sum(r["seconds_total"] for r in runs.values())),
        "hardware": "one laptop CPU, no GPU",
    }
    OUT_PATH.write_text(json.dumps(data, indent=1, ensure_ascii=False))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--workers", type=int, default=2, help="runs at the same time")
    p.add_argument("--threads", type=int, default=6, help="CPU threads per run")
    p.add_argument("--only", default="", help="run only names that contain this text")
    p.add_argument("--summary-only", action="store_true")
    args = p.parse_args()
    if not args.summary_only:
        todo = [(n, f) for n, f in RUNS if n not in finished() and args.only in n]
        with ThreadPoolExecutor(args.workers) as pool:
            for n, f in todo:
                pool.submit(run_one, n, f, args.threads)
    summary()
    print("wrote", OUT_PATH.relative_to(ROOT))


if __name__ == "__main__":
    main()
