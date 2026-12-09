"""Measure how well machines match meaning across Indonesian local languages.

Data: NusaX test set. 400 sentences, each translated by native speakers into
Indonesian, Balinese, Buginese, Banjarese, Javanese (and others).

Test: take a sentence in language A. Out of 400 sentences in language B, does the
method pick the one that means the same thing? We report the share it gets right
(top-1 accuracy) for every pair of languages.

The pair that matters most for wikithons is local language to local language
(a Balinese entry next to a Bugis entry), with no Indonesian in between.

Methods: a letters-only baseline with no AI model, and open embedding models
that run on a normal laptop CPU.

Usage: python core/evaluate_languages.py [model ...]
"""
import csv
import json
import sys
import time
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["indonesian", "balinese", "buginese", "banjarese", "javanese"]
DEFAULT_MODELS = [
    "intfloat/multilingual-e5-small",
    "sentence-transformers/LaBSE",
    "BAAI/bge-m3",
]
BASELINE = "letters-only baseline"


def top1(a, b):
    sims = a @ b.T
    sims = sims.toarray() if hasattr(sims, "toarray") else sims
    return round(float((np.asarray(sims).argmax(1) == np.arange(sims.shape[0])).mean()), 4)


def matrix(emb):
    return {a: {b: top1(emb[a], emb[b]) for b in LANGS if b != a} for a in LANGS}


def main():
    models = sys.argv[1:] or DEFAULT_MODELS
    rows = list(csv.DictReader(open(ROOT / "data/external/nusax/test.csv", encoding="utf8")))
    n = len(rows)
    out_path = ROOT / "data/language_eval.json"
    results = json.loads(out_path.read_text()) if out_path.exists() else {}

    vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)
    allv = vec.fit_transform([r[l] for l in LANGS for r in rows])
    emb = {l: allv[i * n:(i + 1) * n] for i, l in enumerate(LANGS)}
    results[BASELINE] = {"pairs": matrix(emb), "n": n}
    print(BASELINE, results[BASELINE]["pairs"], flush=True)
    out_path.write_text(json.dumps(results, indent=2))

    from sentence_transformers import SentenceTransformer
    for name in models:
        t0 = time.time()
        model = SentenceTransformer(name, device="cpu")
        prefix = "query: " if "e5" in name else ""
        emb = {l: model.encode([prefix + r[l] for r in rows], batch_size=16,
                               normalize_embeddings=True, show_progress_bar=False) for l in LANGS}
        results[name] = {"pairs": matrix(emb), "n": n, "seconds_on_cpu": round(time.time() - t0)}
        print(name, results[name]["pairs"], flush=True)
        out_path.write_text(json.dumps(results, indent=2))
        del model


if __name__ == "__main__":
    main()
