# How Benang Merah works

## What the host asked for

From the Mozilla Foundation Fellowship 2027 brief for BASAibu:

> Young people across Indonesia are writing policy proposals in their own local
> languages, but the volume and linguistic diversity make it hard for fellow
> contributors, staff, and juries to fully comprehend each proposal or see
> patterns emerging across them. Translation alone won't fix this. What the
> community needs are open-source tools that fit into the community's existing
> MediaWiki platform, works across different local languages, and helps people
> surface shared priorities.

## What we learned about wikithons first

From BASAibu's Annual Report 2025, the SMERU endline evaluation (2023) and
regional news reports:

- The cycle is: a youth conference picks issues, wikithons collect entries on
  those issues, the public comments and votes, a jury picks winners, then two
  policy dialogues turn the ideas into a policy brief for government.
- An entry is written in a local language, and the writer adds Indonesian and
  English versions. Entries are short: about 100 to 300 words.
- A wikithon in Bali draws 300 to 850 entries. Other regions draw fewer.
- Jurors include government officials. They read every entry and say they do it
  outside office hours. Staff pre-screen to help.
- The policy brief is drafted from the winners' ideas.
- Each region has its own wiki on its own domain. The same issue (waste, mental
  health, smoking, school dropouts) has been asked in several regions.

So the gap is not translation. It is seeing all entries together: across one
wikithon, and across wikis.

## What we measured

`core/evaluate_languages.py` asks one question: given a sentence in language A,
can a method pick the sentence with the same meaning out of 400 in language B?
Data: the NusaX test set, translated by native speakers. Results are in
`data/language_eval.json` and on the demo page.

Findings:

1. Bugis is the hard one. The best method gets 85% from Bugis to Indonesian.
   Balinese, Banjar and Javanese are at 94% to 100% with the better models.
2. A small, widely used model (multilingual-e5-small) gets 37% from Bugis to Indonesian.
3. Counting shared letters, with no AI model, does as well as or better than
   every neural model on this test. These translations share names and
   loanwords. Real entries will share fewer, so this is a best case for it.
4. Makassarese and Sasak are not in NusaX. No open translation model covers
   both. Nobody has published numbers for them on this kind of task.

What this means for design: no single method can be trusted alone, the weakest
languages need a fluent person, and the tool must show its doubt.

## How entries are grouped

`core/build.py`, two passes with a person in between.

**Pass 1, discover.** With no groups defined, the machine proposes draft groups
of entries that read alike. It gives them no names, only the words that stand out.

**A person** reads the drafts, merges or splits them, and writes a name and one
plain sentence for each group. This lives in `themes.json`, or on a wiki page.

**Pass 2, sort.** The machine places each entry next to the group whose sentence
it is closest to.

- Closeness is 70% the writer's own Indonesian version and 30% the original
  text, both read by BGE-M3 on a normal CPU.
- All entries answer the same question, so they look alike to a model. We
  subtract what they all share before comparing.
- A weak match is placed but flagged for a person.
- An entry close to no group stays a lone voice.
- An entry a person has moved is never moved back.

On the 65 sample entries (`tests/check_groups.py`): 57 placed as intended, 3 held
back as lone voices, 3 misplaced but flagged, 2 misplaced with no flag. Sorting
on the original text alone gets 43 of 62. Sorting on the writer's Indonesian
version alone gets 56 of 62. The sample entries are made up, so read these as a
check that the method works at all, not as a score.

## What the machine never does

- It does not name groups.
- It does not rank, score or pick winners.
- It does not write summaries. Every group shows real entries in their original language.
- It does not show machine translation. The only translations shown are the writers' own.
- It does not send entry text to an outside service. The model runs locally.

## How it fits MediaWiki

- `Special:BenangMerah/<set>` and `<benangmerah set="..."/>` show the reader.
- `BenangMerah:<set>` is a wiki page that holds the machine's output.
- `BenangMerah:<set>/edits` is a wiki page that holds people's changes. The
  reader saves to it through the normal edit API, so each change has an author,
  a summary, a diff and an undo button, and page protection decides who may edit.
- The builder runs outside the web server (a staff laptop or a small cron job).
  The wiki itself needs no GPU, no search server and no AI service.

The BASAibu wikis use Semantic MediaWiki and Page Forms. Entries there are pages
in the `WikithonResponse:` namespace with properties for each language version.
`core/fetch_wiki.py` has one field map to change for that.

## What is not known yet

- How well any of this works on real entries. The sample set is small and made up.
- How to handle Balinese speech levels, Bugis and Makassarese spelling variants
  (the glottal stop is written as k, ', q or nothing), and entries that mix
  Indonesian with the local language.
- Makassarese and Sasak quality, which needs a test set built with speakers.
- The design questions on the demo page, which belong to the writers, staff and jurors.
