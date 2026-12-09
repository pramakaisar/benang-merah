"""Check the sample entries' local-language words against text written by native speakers.

For each word in a sample entry, is it found in a native-written corpus of the
same language (NusaX, NusaWrites)? Words that also appear in the entry's
Indonesian version are skipped (loanwords and names). A word that is missing is
not proof of an error, the corpora are small, but it is where to look first.
Sasak has no open corpus here, so it cannot be checked this way.
"""
import csv, json, re, sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
csv.field_size_limit(10**9)

def words(s):
    return re.findall(r"[a-zà-ÿ']+", s.lower().replace("’", "'"))

corpus = defaultdict(set)
for split in ("train", "valid", "test"):
    for r in csv.DictReader(open(ROOT / f"data/external/nusax/{split}.csv", encoding="utf8")):
        for lang, col in (("ban", "balinese"), ("bug", "buginese"), ("bjn", "banjarese")):
            corpus[lang].update(words(r[col]))
for f in (ROOT / "data/external/nusawrites").glob("*.csv"):
    lang = "mak" if "-mak-" in f.name else "bug"
    for r in csv.DictReader(open(f, encoding="utf8")):
        corpus[lang].update(words(r["text"]))

def known(w, vocab):
    if w in vocab or w.strip("'") in vocab:
        return True
    bare = w.replace("'", "")
    return any(v.replace("'", "") == bare for v in vocab) if len(bare) > 3 else False

entries = json.loads((ROOT / "data/sample/entries.json").read_text())["entries"]
tot = defaultdict(lambda: [0, 0]); miss = defaultdict(lambda: defaultdict(list))
novocab = {l: {v.replace("'", "") for v in corpus[l]} for l in corpus}
for e in entries:
    if e["lang"] not in corpus:
        continue
    indo = set(words(e["text_id"])) | set(words(e["title"]))
    for w in set(words(e["text"])):
        if w in indo or len(w) < 3:
            continue
        tot[e["lang"]][0] += 1
        if w in corpus[e["lang"]] or w.replace("'", "") in novocab[e["lang"]]:
            tot[e["lang"]][1] += 1
        else:
            miss[e["lang"]][e["id"]].append(w)
for lang in tot:
    n, ok = tot[lang]
    print(f"{lang}: corpus {len(corpus[lang])} words. {ok} of {n} local words found ({100*ok//n}%)")
    if "-v" in sys.argv:
        for eid, ws in miss[lang].items():
            print("   ", eid, " ".join(sorted(ws)))
