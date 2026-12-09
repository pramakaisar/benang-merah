"""Does the fine-tuned model also help on text it was not trained on?

core/finetune.py trains and tests on NusaX, which is reviews and opinions about
hotels, food and phones. Wikithon entries are about public policy. This script
checks the fine-tuned model on the 65 sample entries about waste
(data/sample/entries.json), which include Makassarese and Sasak, two languages
with no training pairs at all.

Three checks, each for the untouched model and the fine-tuned ones:
  1. Own translation: take an entry in its local language. Out of the 65
     Indonesian versions, does the model pick the one by the same writer?
  2. Sorting, no thresholds: put each entry with the closest group sentence
     (same as the last part of tests/check_groups.py). Count how many land in
     the group the sample's writer had in mind.
  3. Full grouping: run core/build.py as it is, with only the model swapped,
     and count as tests/check_groups.py does. The thresholds in build.py were
     set for BGE-M3, so this one is a rough guide only.

Nothing here changes core/build.py or web/data. The sample entries are made up,
so this is a sanity check, not a score.

A follow-up, added after seeing the first results: the fine-tuned model got
worse at sorting by topic. So we also try models whose weights sit part of the
way between the untouched model and the fine-tuned one (--blend). The mixing
share was not picked on VALID. We looked at it after the fact, on TEST and on
the sample entries, so read it as a lead to follow, not as a result.

Usage: python core/finetune_ood.py            (after core/finetune_suite.py)
       python core/finetune_ood.py --blend    (adds the part-way models)
"""
import contextlib
import io
import json
import sys
import tempfile
from collections import defaultdict
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "core"))
sys.path.insert(0, str(ROOT / "tests"))
import build  # noqa: E402
from finetune import BASE_MODEL, OUT_PATH, PREFIX  # noqa: E402

SEED_TO_GROUP = {"reuse": "bring-your-own", "sort": "sort-and-make-value", "adat": "custom-and-shame",
                 "river": "rivers-and-sea", "burn": "stop-burning", "infra": "government-services",
                 "educate": "teach-in-our-language", "tourism": "visitors", "producer": "producers",
                 "cost": "small-sellers", "lone": None}  # same table as tests/check_groups.py
LANG_NAMES = {"ban": "balinese", "bjn": "banjarese", "bug": "buginese", "mak": "makassarese", "sas": "sasak"}
BUILD_EMBED = build.embed   # the reader's own embed function (BGE-M3, cached on disk)
ENTRIES_PATH = ROOT / "data/sample/entries.json"
THEMES_PATH = ROOT / "data/sample/themes.json"


def top1_by_lang(a, b, langs):
    sims = a @ b.T
    sims = sims.toarray() if hasattr(sims, "toarray") else np.asarray(sims)
    hit = sims.argmax(1) == np.arange(len(langs))
    out = {"all": {"right": int(hit.sum()), "of": len(langs)}}
    by = defaultdict(list)
    for h, l in zip(hit, langs):
        by[LANG_NAMES.get(l, l)].append(bool(h))
    for l, hs in sorted(by.items()):
        out[l] = {"right": int(sum(hs)), "of": len(hs)}
    return out


def sorting(embed, entries, themes):
    """Closest group sentence, no thresholds. Entries meant as lone voices are left out."""
    anchors = embed([t["description_id"] for t in themes])
    vecs = {f: embed([e[f] for e in entries]) for f in ("text", "text_id")}
    out = {}

    def count(v, mu):
        pick = (v @ build.center(anchors, mu).T).argmax(1)
        scored = [(themes[p]["id"], SEED_TO_GROUP[e["seed"]]) for p, e in zip(pick, entries) if e["seed"] != "lone"]
        return {"right": sum(a == b for a, b in scored), "of": len(scored)}

    for label, field in (("original_text_only", "text"), ("writers_indonesian_only", "text_id")):
        mu = np.vstack([vecs[field], anchors]).mean(0)
        out[label] = count(build.center(vecs[field], mu), mu)
    mu = np.vstack([vecs["text_id"], anchors]).mean(0)   # the mix build.py uses
    mix = (build.WEIGHTS["bridge"] * build.center(vecs["text_id"], mu)
           + build.WEIGHTS["original"] * build.center(vecs["text"], vecs["text"].mean(0)))
    out["mix_as_in_build"] = count(mix / np.linalg.norm(mix, axis=1, keepdims=True), mu)
    return out


def full_grouping(embed, entries):
    """Run build.main() untouched, with only its embed function swapped, into a temp file."""
    seeds = {e["id"]: e["seed"] for e in entries}
    old_embed, old_argv = build.embed, sys.argv
    with tempfile.TemporaryDirectory() as tmp:
        dst = Path(tmp) / "out.json"
        build.embed = lambda texts, cache_dir: embed(texts)
        sys.argv = ["build.py", str(ENTRIES_PATH), str(dst), str(THEMES_PATH)]
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                build.main()
        finally:
            build.embed, sys.argv = old_embed, old_argv
        out = json.loads(dst.read_text())
    flagged = {x for t in out["themes"] for x in t["check"]}
    res = {"placed_as_intended": 0, "held_back_as_lone": 0, "misplaced_but_flagged": 0, "misplaced_no_flag": 0}
    for e in out["entries"]:
        want, got = SEED_TO_GROUP[seeds[e["id"]]], e["theme"]
        key = ("placed_as_intended" if got == want else "held_back_as_lone" if got is None
               else "misplaced_but_flagged" if e["id"] in flagged else "misplaced_no_flag")
        res[key] += 1
    res["of"] = len(out["entries"])
    return res


def check_model(embed, entries, themes):
    langs = [e["lang"] for e in entries]
    local, indo = embed([e["text"] for e in entries]), embed([e["text_id"] for e in entries])
    return {
        "own_translation_local_to_indonesian": top1_by_lang(local, indo, langs),
        "own_translation_indonesian_to_local": top1_by_lang(indo, local, langs),
        "sorting_no_thresholds": sorting(embed, entries, themes),
        "full_grouping_build_py": full_grouping(embed, entries),
    }


def main():
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sentence_transformers import SentenceTransformer
    entries = json.loads(ENTRIES_PATH.read_text())["entries"]
    themes = json.loads(THEMES_PATH.read_text())
    data = json.loads(OUT_PATH.read_text())
    results = {}

    # letters-only baseline, for the own-translation check only
    langs = [e["lang"] for e in entries]
    m = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True).fit_transform(
        [e["text"] for e in entries] + [e["text_id"] for e in entries])
    results["letters-only baseline"] = {
        "own_translation_local_to_indonesian": top1_by_lang(m[:len(entries)], m[len(entries):], langs),
        "own_translation_indonesian_to_local": top1_by_lang(m[len(entries):], m[:len(entries)], langs)}

    models = {"multilingual-e5-small, untouched": BASE_MODEL}
    for name, run in sorted(data["runs"].items()):
        if run.get("saved_to") and (ROOT / run["saved_to"]).exists():
            models[f"fine-tuned: {name}"] = str(ROOT / run["saved_to"])
    for label, path in models.items():
        model = SentenceTransformer(path, device="cpu")
        embed = lambda texts, model=model: model.encode(  # noqa: E731
            [PREFIX + t for t in texts], batch_size=8, normalize_embeddings=True, show_progress_bar=False)
        results[label] = check_model(embed, entries, themes)
        print(label, json.dumps(results[label]), flush=True)
        del model

    # BGE-M3, the model the reader uses today (embeddings come from the build cache when present)
    cache = ROOT / "data/cache/embeddings"
    results["BAAI/bge-m3 (used by the reader today)"] = check_model(lambda t: BUILD_EMBED(t, cache), entries, themes)
    print("bge-m3", json.dumps(results["BAAI/bge-m3 (used by the reader today)"]), flush=True)

    data = json.loads(OUT_PATH.read_text())
    data["out_of_domain"] = {
        "what": "65 made-up sample entries about waste, in Balinese, Banjarese, Sasak, Buginese and Makassarese, "
                "each with its writer's own Indonesian version. Not NusaX, not reviews. A sanity check, not a score.",
        "entries_by_language": {LANG_NAMES[l]: langs.count(l) for l in sorted(set(langs))},
        "results": results,
    }
    OUT_PATH.write_text(json.dumps(data, indent=1, ensure_ascii=False))


def blend(shares=(0.25, 0.5, 0.75), run_name="main-seed0"):
    """Part-way models: weights = (1 - share) * untouched + share * fine-tuned."""
    import torch
    from sentence_transformers import SentenceTransformer
    from finetune import LANGS, embed_eval, load, matrix, summarize
    entries = json.loads(ENTRIES_PATH.read_text())["entries"]
    themes = json.loads(THEMES_PATH.read_text())
    data = json.loads(OUT_PATH.read_text())
    base = SentenceTransformer(BASE_MODEL, device="cpu")
    tuned = SentenceTransformer(str(ROOT / data["runs"][run_name]["saved_to"]), device="cpu")
    sd_base = {k: v.clone() for k, v in base[0].auto_model.state_dict().items()}
    sd_tuned = tuned[0].auto_model.state_dict()
    test = load("test")
    out = {}
    for share in shares:
        mixed = {k: ((1 - share) * v + share * sd_tuned[k]) if v.is_floating_point() else v
                 for k, v in sd_base.items()}
        base[0].auto_model.load_state_dict(mixed)
        base.eval()
        embed = lambda texts: base.encode(  # noqa: E731
            [PREFIX + t for t in texts], batch_size=8, normalize_embeddings=True, show_progress_bar=False)
        with torch.no_grad():
            pairs = matrix(embed_eval(base, test, LANGS), LANGS)
            out[str(share)] = {"nusax_test_summary": summarize(pairs), **check_model(embed, entries, themes)}
        print(share, json.dumps(out[str(share)]), flush=True)
    data = json.loads(OUT_PATH.read_text())
    data["out_of_domain"]["part_way_models"] = {
        "what": f"weights mixed between the untouched model (share 0) and {run_name} (share 1). "
                "Looked at after the fact on TEST and on the sample entries. Not selected on VALID.",
        "by_share_of_fine_tuned_weights": out}
    OUT_PATH.write_text(json.dumps(data, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    if "--blend" in sys.argv:
        blend()
    else:
        main()
