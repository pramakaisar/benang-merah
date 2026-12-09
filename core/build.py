"""Benang Merah: group wikithon entries that say similar things, across languages.

Input : entries (JSON file, or pulled from a MediaWiki site with core/fetch_wiki.py)
Output: one JSON file that the reader page shows. Nothing is hidden: every group
        lists every entry in it, and entries that fit no group are kept as
        "lone voices" instead of being dropped.

Two passes, with a person in between:
  Pass 1, discover. With no groups defined yet, the machine proposes draft
          groups of entries that read alike. It does not name them.
  A person reads the drafts, merges or splits them, and writes a name and one
          plain sentence for each group (themes.json, or a page on the wiki).
  Pass 2, sort. The machine places every entry next to the group whose
          sentence it is closest to. Weak matches are flagged for a person.
          Entries close to no group stay "lone voices". Entries a person has
          moved by hand are never moved back.

The machine never names, ranks or scores entries, and never picks winners.

How closeness is measured (see docs/method.md for why):
  - mostly the writer's own Indonesian version, read by an open multilingual model
  - partly the original local-language text, read by the same model
Each entry already carries its writer's Indonesian version on the wiki, so the
bridge between languages is the writer's own words, not a machine translation.

Usage: python core/build.py entries.json out.json [themes.json] [edits.json]
"""
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from sklearn.cluster import AgglomerativeClustering
from sklearn.feature_extraction.text import TfidfVectorizer

ROOT = Path(__file__).resolve().parent.parent
MODEL = "BAAI/bge-m3"
WEIGHTS = {"bridge": 0.7, "original": 0.3}
LONE_BELOW = 0.08     # closer than this to no group: the entry is a lone voice
UNSURE_BELOW = 0.15   # weak match: lone voice if the runner-up is nearly as close...
UNSURE_MARGIN = 0.015
CHECK_BELOW = 0.15    # ...otherwise placed, but flagged for a person to check
DRAFT_THRESHOLD = 0.12  # pass 1 only: how alike entries must be to form a draft group

STOP_ID = set("""yang dan di ke dari untuk dengan pada itu ini juga tidak kalau saya kita kami
mereka ada atau karena sudah akan bisa harus perlu lebih banyak semua setiap jadi lagi saat
oleh para agar tetapi tapi hanya dalam sebagai adalah bukan jangan masih seperti lalu pun
nya orang punya dulu sekarang sangat sekali hari tiap mari sebaiknya mohon tolong maka""".split())


def embed(texts, cache_dir):
    """Embed with a local open model. Cached on disk so reruns are instant."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    keys = [hashlib.sha1((MODEL + "|" + t).encode()).hexdigest() for t in texts]
    missing = [i for i, k in enumerate(keys) if not (cache_dir / f"{k}.npy").exists()]
    if missing:
        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer(MODEL, device="cpu")
        vecs = model.encode([texts[i] for i in missing], batch_size=8,
                            normalize_embeddings=True, show_progress_bar=False)
        for i, v in zip(missing, vecs):
            np.save(cache_dir / f"{keys[i]}.npy", v.astype(np.float32))
    return np.stack([np.load(cache_dir / f"{k}.npy") for k in keys])


def letters_similarity(texts):
    vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)
    m = vec.fit_transform(texts)
    return (m @ m.T).toarray()


def rescale(sim):
    """Put each signal on the same 0..1 footing before mixing."""
    off = sim[~np.eye(len(sim), dtype=bool)]
    lo, hi = np.percentile(off, 5), np.percentile(off, 99.5)
    return np.clip((sim - lo) / (hi - lo), 0, 1)


def kept_terms(entries):
    """Words the writers chose not to translate.

    Writers often keep a local word in their Indonesian version and explain it in
    brackets, like: siri' (rasa malu dan harga diri). We collect those. The gloss
    is the writer's own.
    """
    found = {}
    for e in entries:
        en_gloss = dict(re.findall(r"([\w'’\- ]{3,30}?) \(([^)]{3,80})\)", e.get("text_en", "")))
        for term, gloss in re.findall(r"([\w'’\-]+(?: [\w'’\-]+){0,2}) \(([^)]{3,80})\)", e["text_id"]):
            words = term.split()
            # keep the longest tail of the phrase that really appears in the original text
            for start in range(len(words)):
                cand = " ".join(words[start:])
                if cand.lower() in e["text"].lower():
                    key = cand.lower()
                    item = found.setdefault(key, {"term": cand, "gloss_id": gloss, "gloss_en": "",
                                                  "lang": e["lang"], "entries": []})
                    for k, g in en_gloss.items():
                        if k.strip().lower().endswith(key):
                            item["gloss_en"] = g
                    item["entries"].append(e["id"])
                    break
    return sorted(found.values(), key=lambda t: t["term"].lower())


def distinctive_words(group_texts, all_texts, k=6):
    vec = TfidfVectorizer(token_pattern=r"[a-zA-Z']{4,}", lowercase=True, stop_words=list(STOP_ID))
    vec.fit(all_texts)
    scores = np.asarray(vec.transform([" ".join(group_texts)]).todense()).ravel()
    vocab = np.array(vec.get_feature_names_out())
    return [w for w in vocab[scores.argsort()[::-1][:k]]]


def center(x, mu):
    """Every entry here is about the same question, so they all look alike to a model.
    Taking away what they all share leaves what makes each one different."""
    x = x - mu
    return x / np.linalg.norm(x, axis=1, keepdims=True)


def main():
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    themes_path = Path(sys.argv[3]) if len(sys.argv) > 3 else src.parent / "themes.json"
    edits_path = Path(sys.argv[4]) if len(sys.argv) > 4 else None
    data = json.loads(src.read_text())
    entries = data["entries"]
    ids = [e["id"] for e in entries]
    n = len(entries)
    cache = ROOT / "data/cache/embeddings"
    defined = json.loads(themes_path.read_text()) if themes_path.exists() else []
    # changes people made by hand: the machine keeps them
    human = list(data.get("edits", []))
    if edits_path and edits_path.exists():
        human += json.loads(edits_path.read_text()).get("edits", [])
    pinned = {ed["entry"]: ed.get("to") for ed in human if ed.get("type") == "move"}

    bridge = embed([e.get("text_id") or e["text"] for e in entries], cache)
    original = embed([e["text"] for e in entries], cache)
    anchors = embed([t["description_id"] for t in defined], cache) if defined else np.zeros((0, bridge.shape[1]))
    mu = np.vstack([bridge, anchors]).mean(0)
    vec = WEIGHTS["bridge"] * center(bridge, mu) + WEIGHTS["original"] * center(original, original.mean(0))
    vec = vec / np.linalg.norm(vec, axis=1, keepdims=True)
    sim = vec @ vec.T

    assigned, score, check = {}, {}, set()
    if defined:
        to_anchor = vec @ center(anchors, mu).T
        for i, e in enumerate(entries):
            order = to_anchor[i].argsort()[::-1]
            best, second = float(to_anchor[i, order[0]]), float(to_anchor[i, order[1]])
            score[e["id"]] = round(best, 3)
            if e["id"] in pinned:
                assigned[e["id"]] = pinned[e["id"]]
            elif best < LONE_BELOW or (best < UNSURE_BELOW and best - second < UNSURE_MARGIN):
                assigned[e["id"]] = None
            else:
                assigned[e["id"]] = defined[order[0]]["id"]
                if best < CHECK_BELOW:
                    check.add(e["id"])
        group_defs = [(t["id"], t) for t in defined]
    else:
        labels = AgglomerativeClustering(n_clusters=None, metric="precomputed", linkage="average",
                                         distance_threshold=1 - DRAFT_THRESHOLD).fit_predict(1 - sim)
        size = Counter(labels)
        for i, e in enumerate(entries):
            assigned[e["id"]] = f"draft-{labels[i]}" if size[labels[i]] >= 2 else None
        group_defs = [(f"draft-{lab}", None) for lab, c in size.items() if c >= 2]

    all_id = [e.get("text_id") or "" for e in entries]
    pos = {eid: i for i, eid in enumerate(ids)}
    themes = []
    for gid, tdef in group_defs:
        g = [pos[eid] for eid in ids if assigned[eid] == gid]
        if not g:
            continue
        rank = (lambda i: -score.get(ids[i], 0)) if defined else (lambda i: -float(sim[i, g].mean()))
        central = sorted(g, key=rank)
        themes.append({
            "id": gid,
            "name": tdef["name"] if tdef else None,  # None means: nobody has named this group yet
            "description": {"id": tdef["description_id"], "en": tdef.get("description_en", "")} if tdef else None,
            "hint_words": distinctive_words([all_id[i] for i in g], all_id),
            "entries": [ids[i] for i in central],
            "by_wiki": dict(Counter(entries[i]["wiki"] for i in g)),
            "by_lang": dict(Counter(entries[i]["lang"] for i in g)),
            "fit": {ids[i]: score.get(ids[i]) for i in g},
            "check": [ids[i] for i in g if ids[i] in check],
        })
    themes.sort(key=lambda t: (-len(t["by_wiki"]), -len(t["entries"])))
    lone = [eid for eid in ids if assigned[eid] is None]

    out_entries = []
    for i, e in enumerate(entries):
        order = sim[i].argsort()[::-1]
        near = [{"id": ids[j], "closeness": round(float(sim[i, j]), 3)}
                for j in order if j != i and entries[j]["lang"] != e["lang"]][:3]
        item = {k: e.get(k, "") for k in ("id", "wiki", "lang", "user", "title", "text", "text_id", "text_en")}
        item["page"] = e.get("page")
        item["theme"] = assigned[e["id"]]
        item["placed_by"] = "person" if e["id"] in pinned else "machine"
        item["near_other_languages"] = near
        out_entries.append(item)

    eval_path = ROOT / "data/language_eval.json"
    out = {
        "generated_by": "Benang Merah core/build.py",
        "sample": bool(data.get("sample", True)),
        "pass": "sort" if defined else "discover",
        "wikis": data["wikis"],
        "method": {"model": MODEL, "weights": WEIGHTS, "lone_below": LONE_BELOW, "check_below": CHECK_BELOW},
        "themes": themes,
        "lone": lone,
        "entries": out_entries,
        "kept_terms": kept_terms(entries),
        "language_eval": json.loads(eval_path.read_text()) if eval_path.exists() else None,
    }
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1))

    print(f"pass: {out['pass']}. {n} entries -> {len(themes)} groups, {len(lone)} lone voices, {len(check)} to check")
    by = {e["id"]: e for e in entries}
    for t in themes:
        seeds = Counter(by[x].get("seed", "?") for x in t["entries"])
        label = t["name"]["en"] if t["name"] else ", ".join(t["hint_words"][:4])
        print(f"  {len(t['entries']):2d} {label[:44]:44s} {t['by_wiki']} seeds={dict(seeds)} check={t['check']}")
    print("  lone:", [(x, by[x].get("seed")) for x in lone])


if __name__ == "__main__":
    main()
