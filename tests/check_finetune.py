"""Print the fine-tuning results from data/finetune_eval.json. No training happens here.

To produce the file: python core/finetune_suite.py, then python core/finetune_ood.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data/finetune_eval.json").read_text())
s, runs = data["summary"], data["runs"]
LANGS = ["indonesian", "balinese", "buginese", "banjarese", "javanese"]
SHORT = {"indonesian": "ind", "balinese": "ban", "buginese": "bug", "banjarese": "bjn", "javanese": "jav"}


def pct(x):
    return "   -  " if x is None else f"{100 * x:5.1f}%"


def rng(d):
    return "        -          " if d is None else f"{pct(d['mean'])} ({pct(d['min']).strip()} to {pct(d['max']).strip()})"


print("Splits:", data["split_check"]["rows"])
for lang, c in data["split_check"]["by_language"].items():
    near = c["closest_train_or_valid_sentence"]
    print(f"  {lang:11s} same text in test and train/valid: {c['exact_same_text_in_test_and_train_or_valid']}, "
          f"closest look-alike {near['max_similarity']}, test sentences above 0.8: {near['test_sentences_above_0.8']}")
assert all(c["exact_same_text_in_test_and_train_or_valid"] == 0 for c in data["split_check"]["by_language"].values())

base, main, held = s["baseline"], s["main_all_four_languages"], s["held_out_no_buginese"]
ref = s["reference_from_language_eval_json"]
letters, bge = ref["letters-only baseline"], ref["BAAI/bge-m3"]
print(f"\nBaseline matches data/language_eval.json: {base['reproduces_language_eval_json']}")
assert base["pairs"]["buginese"]["indonesian"] == 0.3675

print("\nTop-1 on the 400 NusaX test sentences")
print(f"{'direction':12s} {'letters':>7s} {'BGE-M3':>7s} {'e5-small':>8s}  {'e5-small fine-tuned':<26s} {'trained without Buginese':<26s}")
rows = [(a, b) for a in LANGS for b in LANGS if a != b and "indonesian" in (a, b)]
rows += [(a, b) for a in LANGS for b in LANGS if a != b and "indonesian" not in (a, b)]
for a, b in rows:
    print(f"{SHORT[a]} -> {SHORT[b]:5s} {pct(letters['pairs'][a][b]):>7s} {pct(bge['pairs'][a][b]):>7s} "
          f"{pct(base['pairs'][a][b]):>8s}  {rng(main and main['pairs'][a][b]):<26s} {rng(held and held['pairs'][a][b]):<26s}")
for key in ("mean_local_to_indonesian", "mean_indonesian_to_local", "mean_local_to_local", "mean_all_directions",
            "mean_buginese_any_direction"):
    print(f"{key[:28]:28s} letters {pct(letters['summary'][key])}  BGE-M3 {pct(bge['summary'][key])}  "
          f"e5-small {pct(base['summary'][key])}  fine-tuned {rng(main and main['summary'][key])}  "
          f"without Buginese {rng(held and held['summary'][key])}")
if main:
    print(f"fine-tuned = mean (min to max) over {main['summary']['mean_all_directions']['runs']} seeds; "
          f"without Buginese = {held['summary']['mean_all_directions']['runs'] if held else 0} seeds")

size = s["buginese_data_size"]
print("\nHow many Buginese sentences are needed? (Buginese to Indonesian / Indonesian to Buginese, top-1)")
print(f"  0 sentences, untouched model:      {pct(base['pairs']['buginese']['indonesian'])} / {pct(base['pairs']['indonesian']['buginese'])}")
for n, r in size["buginese_only"].items():
    if r:
        print(f"  {n:>3s} Buginese sentences only:       {pct(r['buginese_to_indonesian'])} / {pct(r['indonesian_to_buginese'])}"
              f"   ({r['seconds_total']}s)")
for n, r in size["buginese_plus_other_three_languages"].items():
    if not r:
        continue
    a, b = r["buginese_to_indonesian"], r["indonesian_to_buginese"]
    a, b = (a["mean"], b["mean"]) if isinstance(a, dict) else (a, b)
    print(f"  {n:>3s} Buginese + 3 other languages:  {pct(a)} / {pct(b)}")

ab = s["pairs_ablation"]
if ab["local_with_indonesian_only_seed0"]:
    print("\nWhich pairs to train on (seed 0):")
    for label, key in (("local with Indonesian only", "local_with_indonesian_only_seed0"),
                       ("plus local with local", "local_with_indonesian_and_local_with_local_seed0")):
        t = ab[key]["summary"]
        print(f"  {label:28s} local to ind {pct(t['mean_local_to_indonesian'])}  "
              f"local to local {pct(t['mean_local_to_local'])}  bug to ind {pct(t['buginese_to_indonesian'])}")

ood = data.get("out_of_domain")
if ood:
    print("\nOut of domain: 65 made-up sample entries about waste (not a score)")
    print(f"  {'model':40s} {'own translation':>16s} {'sort: original':>15s} {'sort: Indonesian':>17s} {'sort: mix':>10s}  full grouping")
    for name, r in ood["results"].items():
        own = r["own_translation_local_to_indonesian"]["all"]
        so, fg = r.get("sorting_no_thresholds"), r.get("full_grouping_build_py")
        cell = lambda d: f"{d['right']}/{d['of']}"  # noqa: E731
        print(f"  {name[:40]:40s} {cell(own):>16s} "
              + (f"{cell(so['original_text_only']):>15s} {cell(so['writers_indonesian_only']):>17s} "
                 f"{cell(so['mix_as_in_build']):>10s}  {fg['placed_as_intended']} as intended, "
                 f"{fg['held_back_as_lone']} lone, {fg['misplaced_but_flagged']} flagged, {fg['misplaced_no_flag']} wrong"
                 if so else ""))
    part = ood.get("part_way_models")
    if part:
        print("  Part-way models (share of fine-tuned weights; looked at after the fact, not picked on VALID):")
        for share, r in part["by_share_of_fine_tuned_weights"].items():
            so, fg, own = r["sorting_no_thresholds"], r["full_grouping_build_py"], r["own_translation_local_to_indonesian"]["all"]
            print(f"    share {share:5s} NusaX bug to ind {pct(r['nusax_test_summary']['buginese_to_indonesian'])}  "
                  f"own translation {own['right']}/{own['of']}  sort: Indonesian {so['writers_indonesian_only']['right']}/62  "
                  f"sort: mix {so['mix_as_in_build']['right']}/62  full grouping {fg['placed_as_intended']} as intended")

total = sum(r["seconds_total"] for r in runs.values())
print(f"\n{len(runs)} runs, {total / 60:.0f} minutes of CPU wall time added up. Longest run: "
      f"{max(r['seconds_total'] for r in runs.values()) / 60:.1f} minutes.")
