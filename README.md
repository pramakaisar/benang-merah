# Benang Merah

By **Prama Kaisar**.

An open-source reader for MediaWiki that shows what wikithon entries written in different
local languages have in common, and leaves the judging to people.

*Menarik benang merah* is Indonesian for "to pull the red thread": to find what
ties many things together.

**Live demo:** https://pramakaisar.github.io/benang-merah/

![The reader showing common threads across four regions](screenshots/2-common-threads.png)

## Goal

Make every wikithon entry count, not only the winners.

When hundreds of young people write policy proposals in Balinese, Bugis,
Makassarese, Banjar and Sasak, a juror, a staff member or another writer should
be able to see in minutes which ideas come up in every region, which come up
only once, and whether the policy brief that goes to government left any of
them out. The tool has to live inside the MediaWiki sites the community already
runs, on ordinary hosting, and people have to stay in charge of every decision.

## Statement

I built Benang Merah as proof of work for the Mozilla Foundation Fellowship
2027, embedded track, in answer to the challenge set by host organisation
BASAibu Wiki. Their brief says that the volume and the number of languages make
it hard for contributors, staff and juries to see patterns across proposals,
and that translation alone will not fix this.

I agree with the brief, and I measured why. On 400 parallel sentences, a small
and widely used multilingual model matches a Bugis sentence to its Indonesian
twin about one time in three. Makassarese and Sasak are in no public test at
all. A tool that trusts a model to read these languages will fail the people
who write in them.

So Benang Merah is built on three rules:

1. **The writer's own words are the bridge.** Every entry already carries its
   writer's Indonesian version. The machine compares those. No machine
   translation is shown anywhere.
2. **The machine proposes, people decide.** People name the groups. People move
   entries. Every change is a wiki revision with a name on it, and the machine
   never undoes it. The machine never ranks, scores or picks winners.
3. **Nothing is dropped.** An entry that fits no group is kept as a lone voice
   and put early in the reading order, because the idea only one person had may
   be the one that matters.

This is an independent project. What should be built for real is for wikithon writers, staff and jurors to
decide, and the open questions for them are listed on the demo page.

## Status and credit

Working demo. The full loop runs: read entries from a wiki, group them, save
the groups back as wiki pages, read them in `Special:BenangMerah`, change them
by hand, and keep those changes on the next run.

Open source under GPL-2.0-or-later, the same licence as MediaWiki.
Copyright © 2026 Prama Kaisar. If you use or build on it, keep the copyright
notice and credit Prama Kaisar. See [LICENSE](LICENSE).

## The problem

BASAibu Wiki runs wikithons in Bali, South Sulawesi, South Kalimantan, West Nusa
Tenggara and Java. Young people write policy proposals in Balinese, Bugis,
Makassarese, Banjar, Sasak and Javanese. One wikithon in Bali draws more than 300
entries. Jurors read every entry, often outside office hours, and the policy
brief that goes to government is drafted from the winning entries.

Nobody can see, across hundreds of entries and several wikis, which ideas keep
coming back and which appear only once. Translation does not fix this: every
entry already has its writer's own Indonesian and English versions.

## What this does

- **Common threads.** Groups entries that make the same proposal, across
  languages and across wikis. Shows which groups appear in every region.
- **Lone voices.** Entries that fit no group get their own page. Nothing is dropped.
- **Reading order.** For a juror short on time: the first few entries cover every
  group, region and language. No entry is ranked by quality.
- **Check a brief.** Paste a draft policy brief and see which groups it leaves out.
- **Search.** A word in one language finds entries written in another, through
  the writers' own translations.
- **History.** Every change a person makes is a wiki revision with a name on it.
  The machine never undoes a person's change.

The machine proposes. People name the groups, move entries and decide.

## Try it

Static demo (no install):

    cd web && python3 -m http.server 8766
    # open http://localhost:8766

Inside a real MediaWiki (needs Docker):

    cd wiki-dev && docker compose up -d && ./setup.sh
    # open http://localhost:8765/index.php/Special:BenangMerah

Run the pipeline yourself:

    uv venv .venv && uv pip install --python .venv/bin/python -r requirements.txt
    .venv/bin/python core/fetch_wiki.py http://localhost:8765 data/from_wiki.json "Waste 2026"
    .venv/bin/python core/build.py data/from_wiki.json out.json data/sample/themes.json
    BM_USER=Admin BM_PASS=... .venv/bin/python core/push_wiki.py http://localhost:8765 out.json "Waste 2026"

## What is in here

| Path | What it is |
| --- | --- |
| `web/` | The reader (one JS file, one CSS file, no build step) and the demo page |
| `mediawiki/BenangMerah/` | MediaWiki extension: `Special:BenangMerah` and the `<benangmerah set="..."/>` tag |
| `core/build.py` | Groups entries. Two passes with a person in between |
| `core/evaluate_languages.py` | Measures how well open models match meaning across local languages |
| `core/fetch_wiki.py`, `core/push_wiki.py` | Read entries from a wiki, save groups back to it |
| `data/sample/` | 65 sample entries and the group names a person wrote |
| `wiki-dev/` | A local MediaWiki for testing |
| `docs/method.md` | How it works, what was measured, what is not known yet |

## About the sample data

The 65 entries in `data/sample/` were written for this demo, on questions
BASAibu Wiki has asked in public. Their wording was checked against text written
by native speakers (`tests/check_words.py`). Real entries belong to their
writers and stay on the wiki.

## Licence

Code: GPL-2.0-or-later, copyright © 2026 Prama Kaisar. See [LICENSE](LICENSE).

Parts made by others keep their own licences. Images: see
[CREDITS.md](CREDITS.md). Test data in `data/external/`: NusaX
(github.com/IndoNLP/nusax) and NusaWrites (github.com/IndoNLP/nusa-writes).
Fonts: Besley and Atkinson Hyperlegible Next, SIL Open Font License.
