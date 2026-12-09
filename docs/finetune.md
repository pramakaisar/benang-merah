# Teaching a small model Buginese on a laptop

## The short version

`docs/method.md` shows that a small open model (multilingual-e5-small) is weak
on Buginese: given a Buginese sentence, it finds the matching Indonesian
sentence out of 400 only 37% of the time.

We trained that same model on 500 sentences that native speakers had translated
into four local languages. No GPU, one laptop CPU, about 25 minutes per run.

- Buginese to Indonesian went from **37% to 93%**. Three training runs with
  different random seeds gave 92.8%, 93.0% and 93.2%.
- That is better than BGE-M3 (77%), a model about five times larger, and better
  than the letters-only baseline (85%).
- A model trained with **no Buginese at all** still reached 86% on Buginese.
- **50 Buginese sentences** were enough to go from 37% to 83%.
- The catch: the trained model got **worse** at sorting entries by topic. It
  learned to find translations, and lost some of its sense of what a text is
  about. So it does not replace the model in the reader today. See "What went
  wrong" below.

All numbers are in `data/finetune_eval.json`. Print them with
`python tests/check_finetune.py`.

## What was trained

- **Model:** `intfloat/multilingual-e5-small`, 118 million parameters, open licence.
- **Data:** NusaX. The same sentences (reviews and opinions about hotels, food,
  phones) translated by native speakers into Indonesian and ten local
  languages. It comes in three parts that share no sentence: train (500
  sentences), valid (100), test (400).
- **Languages used:** Balinese, Buginese, Banjarese, Javanese, each paired with
  Indonesian. The other six NusaX local languages were not used.
- **How:** the model sees a sentence in a local language next to the same
  sentence in Indonesian, or in another local language. It is pushed to put the
  two close together and the other 31 sentences in the batch further away.
  This is the standard contrastive loss with in-batch negatives (the idea
  behind MultipleNegativesRankingLoss), applied in both directions. A sentence
  never appears twice in one batch.
- **Settings:** 2 passes over the data, batch of 32, learning rate 5e-5,
  temperature 0.05. Training sentences are cut at 64 tokens to save time.
  The word table of the model is left as it is. Everything else is trained.
- **Picking the model:** after every half pass the model is scored on valid.
  The best one is kept. Test is used once, at the end, on the kept model.
- **Learning rate:** 5e-5 was picked over 2e-5 in a short trial that looked at
  valid only. Nothing else was tuned.

The test is the same as in `core/evaluate_languages.py`: same 400 test
sentences, same metric (top-1), same `query: ` prefix. The untouched model
scored through the new code gives exactly the numbers already in
`data/language_eval.json` (37% for Buginese to Indonesian).

## Are the splits clean?

Yes. For each of the five languages:

- No test sentence has the same text as a train or valid sentence (after
  lowercasing and removing punctuation).
- No test sentence has a near copy in train or valid. The closest pair by
  shared letter groups scores 0.57 out of 1 in Indonesian and at most 0.61 in
  any language. No pair is above 0.8. The closest Indonesian pair is two
  different reviews that both call a restaurant romantic in the evening.

The three closest pairs are stored in the results file so anyone can read them.

## Results

Share of 400 test sentences matched correctly (top-1). "Fine-tuned" is the mean
of three seeds, with lowest and highest in brackets. "No Buginese" is trained
on Balinese, Banjarese and Javanese only, also three seeds.

| Direction | Letters only | BGE-M3 | e5-small before | e5-small fine-tuned | Trained with no Buginese |
|---|---|---|---|---|---|
| Buginese to Indonesian | 84.5% | 76.8% | 36.8% | **93.0%** (92.8 to 93.2) | 85.8% (85.0 to 86.5) |
| Indonesian to Buginese | 80.5% | 64.8% | 54.5% | **94.8%** (94.5 to 95.0) | 84.4% (83.0 to 85.2) |
| Balinese to Indonesian | 98.5% | 98.2% | 82.0% | 98.9% (98.8 to 99.0) | 98.4% (98.2 to 98.5) |
| Indonesian to Balinese | 98.5% | 94.2% | 82.8% | 99.0% (98.8 to 99.2) | 98.5% (98.2 to 99.0) |
| Banjarese to Indonesian | 99.5% | 99.2% | 90.5% | 99.3% (99.2 to 99.5) | 99.1% (99.0 to 99.2) |
| Indonesian to Banjarese | 99.5% | 98.2% | 90.2% | 99.2% (99.0 to 99.5) | 99.1% (99.0 to 99.2) |
| Javanese to Indonesian | 99.0% | 99.2% | 87.0% | 100% (100 to 100) | 99.9% (99.8 to 100) |
| Indonesian to Javanese | 97.8% | 98.2% | 90.8% | 100% (100 to 100) | 99.8% (99.8 to 100) |
| Mean, local to Indonesian | 95.4% | 93.4% | 74.1% | **97.8%** (97.8 to 97.9) | 95.8% (95.6 to 96.1) |
| Mean, local to local (12 directions) | 87.0% | 84.9% | 77.0% | **94.3%** (94.1 to 94.4) | 89.5% (89.1 to 90.2) |
| Mean, any direction with Buginese | 79.3% | 72.8% | 58.3% | **91.6%** (91.5 to 91.8) | 82.8% (82.2 to 84.0) |

All 20 directions are in the results file and in `tests/check_finetune.py`.

What this shows:

1. **A few hundred sentences change a lot.** The small model goes from the
   worst method on Buginese to the best one we tested, on this test.
2. **The three seeds agree.** The spread between runs is under one point on
   the Indonesian directions.
3. **Local to local improves too**, even though Indonesian is not involved.
   This is the pair that matters most when a Balinese entry sits next to a
   Bugis one.
4. **Balinese, Banjarese and Javanese were already easy.** The letters-only
   baseline is at 98% to 99% there, and the fine-tuned model matches it. The
   real gain is Buginese.

### A language the model saw no pairs for

Trained on Balinese, Banjarese and Javanese only, the model reaches 85.8% on
Buginese to Indonesian (from 36.8%). So most of the gain does not come from
learning Buginese words. It comes from learning the task: put translations
close together. This matters because Makassarese and Sasak have no translated
sentences at all yet.

Adding the Buginese sentences still helps: 85.8% becomes 93.0%.

### How many Buginese sentences are needed?

Buginese to Indonesian / Indonesian to Buginese, top-1 on the test set. One
seed per row. Smaller sets sit inside larger ones.

| Buginese sentences | Buginese only | Buginese plus the other three languages |
|---|---|---|
| 0 | 36.8% / 54.5% (untouched model) | 85.8% / 84.4% (mean of 3 seeds) |
| 50 | 82.8% / 81.0% | 90.0% / 89.8% |
| 100 | 85.8% / 83.5% | 90.8% / 90.8% |
| 250 | 89.2% / 86.8% | 91.0% / 92.5% |
| 500 | 92.0% / 92.0% | 93.0% / 94.8% (mean of 3 seeds) |

For a community that wants to add its language: 50 translated sentences already
give most of the gain, and more keeps helping up to at least 500. Training
together with related languages that already have data helps most when the new
language has few sentences.

One caution: these runs still used the 100 valid sentences in Buginese (or in
the other languages) to pick the best model. A group with only 50 sentences
would not have 100 more for that. In 11 of the 14 training runs the kept
model was the last or second to last one, so a fixed number of passes may work
about as well, but we did not test that.

### Which pairs to train on

One run (seed 0) used only local with Indonesian pairs. The default also uses
local with local pairs half of the time.

| Training pairs | Local to Indonesian | Local to local | Buginese to Indonesian |
|---|---|---|---|
| Local with Indonesian only | 97.8% | 93.3% | 92.8% |
| Plus local with local | 97.8% | 94.4% | 92.8% |

A small gain on local to local, no cost elsewhere. One seed, so treat it as a hint.

## What went wrong: sorting by topic got worse

NusaX is reviews. Wikithon entries are about public policy. So we also checked
the models on the 65 sample entries about waste (`core/finetune_ood.py`). These
include Makassarese and Sasak. The sample entries are made up, so this is a
sanity check and not a score.

| Model | Finds the writer's own Indonesian version (of 65) | Sorted into the intended group, Indonesian version only (of 62) | Same, mix used by the reader (of 62) | Full grouping: placed as intended (of 65) |
|---|---|---|---|---|
| Letters only | 61 | not run | not run | not run |
| e5-small before | 53 | 51 | 50 | 46 |
| e5-small fine-tuned, seed 0 | 59 | 34 | 36 | 30 |
| e5-small fine-tuned, seed 1 | 58 | 31 | 31 | 29 |
| e5-small fine-tuned, seed 2 | 64 | 38 | 37 | 32 |
| e5-small trained with no Buginese | 61 | 43 | 41 | 39 |
| BGE-M3 (the reader today) | 61 | 56 | 56 | 57 |

Two things happened at once:

- **Matching a text to its translation got better out of domain too.** 53 of
  65 became 58 to 64. For Makassarese, a language with no training data, 3 of
  8 became 7 or 8 of 8. With eight entries this is a hint, not a result.
- **Sorting by topic got clearly worse.** 51 of 62 fell to 31 to 38. This
  happened even when only Indonesian text was compared, so it is not about
  local languages. The training only ever asked "is this the same sentence?".
  It never asked "is this about the same thing?". The model moved toward the
  first question and away from the second.

So the fine-tuned model is not a drop-in replacement for the reader's model.
`core/build.py` still uses BGE-M3 and nothing under `web/` was changed.

The thresholds in `core/build.py` were set for BGE-M3, so the last column is
unfair to both e5-small rows. The two middle columns use no thresholds.

### A first look at a fix

After seeing this, we tried models whose weights sit part of the way between
the untouched model and the fine-tuned one (seed 0). No new training. The
mixing share was not picked on valid. We looked at test and at the sample
entries directly, so this is a lead to follow and not a result.

| Share of fine-tuned weights | NusaX Buginese to Indonesian | Own Indonesian version (of 65) | Sorted, Indonesian only (of 62) | Sorted, mix (of 62) |
|---|---|---|---|---|
| 0 (untouched) | 36.8% | 53 | 51 | 50 |
| 0.25 | 79.0% | 61 | 47 | 48 |
| 0.5 | 90.0% | 59 | 43 | 45 |
| 0.75 | 92.8% | 59 | 41 | 40 |
| 1 (fine-tuned) | 92.8% | 59 | 34 | 36 |

There is a trade: more of the fine-tuned weights means better translation
matching and worse topic sorting. A share of 0.25 keeps most of the topic
sense and already beats BGE-M3 on Buginese to Indonesian (79% against 77%).
None of these reach BGE-M3 on sorting (56 of 62).

## How long it took

On one laptop CPU with no GPU, while the laptop was also being used for other work:

- One main run (four languages, 2,000 sentence pairs, 2 passes): 22 to 26
  minutes, of which 18 to 21 minutes is training and the rest is scoring.
- One Buginese-only run: 8 to 10 minutes.
- All 15 runs: 233 minutes added up, about 2 hours on the clock with two runs
  side by side.
- The saved model is about 470 MB and runs on a CPU like the untouched one.

## How to run it again

```
python core/finetune_suite.py          # all 15 runs, about 2 hours
python core/finetune_ood.py            # check on the sample entries
python core/finetune_ood.py --blend    # the part-way models
python tests/check_finetune.py         # print the tables, no training
```

A single run, about 25 minutes:

```
python core/finetune.py --name main-seed0 --seed 0 --save
```

Runs are seeded. Small differences in the last digit are possible on other
CPUs or with a different number of threads. Models are saved under `models/`,
which is not in the repository.

## Limits

- **The test is in-domain.** Train and test sentences are different, but they
  come from the same source, the same kind of text and the same translators.
  Real entries will be harder. The check on the sample entries is the only
  out-of-domain evidence here, and it is small.
- **Small data.** 500 training sentences per language, 400 test sentences. One
  point on the test set is four sentences.
- **Buginese here is one dataset.** One group of translators, one spelling
  style. Bugis writers spell the glottal stop in several ways. We did not test that.
- **No Makassarese or Sasak data.** The "no Buginese" run suggests the gain
  carries over to an unseen language, but Buginese is not Makassarese or
  Sasak. The sample check has 8 and 13 made-up entries for them.
- **The sample entries are not real submissions.** They were written for the
  demo. Counts on them are a sanity check.
- **Sorting by topic got worse**, as shown above. Fine-tuning for translation
  matching alone is not enough for this tool.
- **The data-size rows and the pairs comparison are one seed each.**
- **The letters-only baseline is still strong.** On Balinese, Banjarese and
  Javanese it is as good as the fine-tuned model on this test.

## What the fellowship year would do

Every wikithon entry already has the writer's own Indonesian version next to
the local-language text. So aligned pairs already exist on the wiki, written
by the community, about the topics the tool has to handle.

1. **Ask first.** Collect sentence pairs only from writers who agree, with a
   clear note on what the pairs are used for and how to withdraw.
2. **Build a small test set with speakers** for each language, Makassarese and
   Sasak first, since nothing exists for them. Keep it apart from training
   data. 400 sentence pairs was enough here to see clear differences.
3. **Fine-tune per language and together.** This experiment says 50 to 500
   pairs per language is a useful range and that related languages help each
   other.
4. **Train for topic as well as translation.** Use the groups that staff and
   jurors confirm in the reader as a second training signal, and check the
   part-way models properly, so the model keeps its sense of what a text is
   about.
5. **Evaluate with speakers**, on real entries, not on reviews: do the matches
   and the groups look right to people who read the language?
6. **Publish** the test sets, the training code and the numbers, including
   the ones that do not look good.
