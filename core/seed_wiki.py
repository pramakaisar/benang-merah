"""Turn sample entries into wiki pages for the local test wiki (first line of each file is the page title)."""
import json
import sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for old in out.glob("*.wiki"):
    old.unlink()
data = json.loads(src.read_text())
for e in data["entries"]:
    body = "\n".join([
        "WikithonResponse:" + e["title"],
        "{{WikithonResponse",
        f"|id={e['id']}", f"|title={e['title']}", f"|wiki={e['wiki']}", f"|language={e['lang']}",
        f"|author={e['user']}", f"|text={e['text']}", f"|text_id={e['text_id']}", f"|text_en={e['text_en']}",
        "}}", ""])
    (out / f"{e['id']}.wiki").write_text(body)
template = """Template:WikithonResponse
<div class="wikithon-response">
<p style="font-size:1.15em">{{{text}}}</p>
; Bahasa Indonesia
: {{{text_id}}}
; English
: {{{text_en}}}
<small>{{{author}}}, {{{wiki}}}, {{{language}}}. Sample entry written for a demo, not a real submission.</small>
</div>[[Category:WikithonResponse]]
"""
(out / "_template.wiki").write_text(template)
(out / "_wikis.wiki").write_text("MediaWiki:BenangMerah-wikis.json\n" + json.dumps(data["wikis"], ensure_ascii=False, indent=1))
(out / "_cat.wiki").write_text("Category:WikithonResponse\nSample wikithon entries for the Benang Merah demo.")
print(len(data["entries"]), "pages written to", out)
