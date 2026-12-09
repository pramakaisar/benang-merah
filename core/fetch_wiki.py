"""Read wikithon entries from a MediaWiki site through its public API.

Usage: python core/fetch_wiki.py http://localhost:8765 data/from_wiki.json ["Waste 2026"]

It reads every page in Category:WikithonResponse and takes the fields of the
{{WikithonResponse}} template. On the BASAibu wikis the same fields are stored
as Semantic MediaWiki properties ("Page text", "Response text id",
"Response text en"); FIELD_MAP is the one place to change for that.

It only reads. It sends no entry text to any outside service.
"""
import json
import re
import sys

import requests

FIELD_MAP = {"text": "text", "text_id": "text_id", "text_en": "text_en",
             "lang": "language", "wiki": "wiki", "user": "author", "title": "title"}


def template_fields(wikitext):
    m = re.search(r"\{\{WikithonResponse(.*?)\n\}\}", wikitext, re.S)
    if not m:
        return None
    return {k.strip(): v.strip() for k, v in re.findall(r"\n\|\s*([\w ]+?)\s*=(.*?)(?=\n\||\Z)", m.group(1), re.S)}


def main():
    base, out = sys.argv[1].rstrip("/"), sys.argv[2]
    api = base + "/api.php"
    s = requests.Session()
    s.headers["User-Agent"] = "BenangMerah/0.1 (wikithon reader; run by the wiki's own staff)"
    entries, cont = [], {}
    while True:
        r = s.get(api, params={"action": "query", "format": "json", "formatversion": 2,
                               "generator": "categorymembers", "gcmtitle": "Category:WikithonResponse",
                               "gcmlimit": 50, "prop": "revisions", "rvprop": "content", "rvslots": "main",
                               **cont}, timeout=60).json()
        for page in r.get("query", {}).get("pages", []):
            f = template_fields(page["revisions"][0]["slots"]["main"]["content"])
            if not f:
                continue
            e = {ours: f.get(theirs, "") for ours, theirs in FIELD_MAP.items()}
            e["page"] = page["title"]
            e["id"] = f.get("id") or str(page["pageid"])
            entries.append(e)
        if "continue" not in r:
            break
        cont = r["continue"]
    wikis = json.loads(s.get(base + "/index.php", params={"title": "MediaWiki:BenangMerah-wikis.json", "action": "raw"},
                             timeout=60).text)
    entries.sort(key=lambda e: e["id"])
    edits = []
    if len(sys.argv) > 3:  # name of the set: also read the changes people made on the wiki
        r = s.get(base + "/index.php", params={"title": f"BenangMerah:{sys.argv[3]}/edits", "action": "raw"}, timeout=60)
        if r.ok:
            edits = r.json().get("edits", [])
    json.dump({"wikis": wikis, "entries": entries, "edits": edits, "sample": True},
              open(out, "w"), ensure_ascii=False, indent=1)
    print(len(edits), "human changes read")
    print(len(entries), "entries read from", base)


if __name__ == "__main__":
    main()
