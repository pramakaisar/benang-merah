"""Teach a small open model to match meaning between local languages and Indonesian.

Question: core/evaluate_languages.py shows that a small model (multilingual-e5-small)
is weak on Buginese. Can a few hundred translated sentences fix that, on a laptop CPU?

Data : NusaX. The same sentences translated by native speakers into Indonesian
       and ten local languages. It ships as three files that share no sentence:
       train (500 sentences), valid (100), test (400).
Train: show the model a sentence in a local language next to the same sentence
       in Indonesian (or in another local language). Pull the two together and
       push the other sentences in the batch away. This is the usual contrastive
       loss with in-batch negatives (the idea behind MultipleNegativesRankingLoss),
       used in both directions.
Pick : after every half pass over the training data, score the model on VALID.
       Keep the best one.
Test : score the kept model once on TEST, with the same metric, prefix and test
       file as core/evaluate_languages.py, so numbers can be compared directly.

One call of this script is one training run. core/finetune_suite.py runs the
whole set of experiments and writes the summary.

Usage:
  python core/finetune.py --name baseline --epochs 0
  python core/finetune.py --name main-seed0 --seed 0 --save
  python core/finetune.py --name no-buginese --train-langs balinese,banjarese,javanese
  python core/finetune.py --name bug-only-100 --train-langs buginese --subset buginese=100 --epochs 12
"""
import argparse
import copy
import csv
import fcntl
import json
import re
import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "core"))
from evaluate_languages import LANGS, top1  # noqa: E402  (same languages and metric)

BASE_MODEL = "intfloat/multilingual-e5-small"
PREFIX = "query: "            # same prefix as core/evaluate_languages.py
TARGETS = [l for l in LANGS if l != "indonesian"]
ALL_LOCAL = ["acehnese", "balinese", "banjarese", "buginese", "javanese", "madurese",
             "minangkabau", "ngaju", "sundanese", "toba_batak"]
OUT_PATH = ROOT / "data/finetune_eval.json"
SUBSET_SEED = 1234            # which training sentences a smaller subset keeps (nested: 50 in 100 in 250)


def load(split):
    return list(csv.DictReader(open(ROOT / f"data/external/nusax/{split}.csv", encoding="utf8")))


def norm(text):
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", text.lower())).strip()


def check_splits(langs=LANGS):
    """Make sure no test sentence was seen in train or valid.

    Exact check: the same text after lowercasing and removing punctuation.
    Near check: for every test sentence, the closest train or valid sentence by
    shared letter groups (char 2 to 5 grams, cosine). We report the closest
    pairs so a person can read them.
    """
    from sklearn.feature_extraction.text import TfidfVectorizer
    data = {s: load(s) for s in ("train", "valid", "test")}
    report = {"rows": {s: len(r) for s, r in data.items()}, "by_language": {}}
    for lang in langs:
        texts = {s: [norm(r[lang]) for r in rows] for s, rows in data.items()}
        seen = texts["train"] + texts["valid"]
        exact = len(set(texts["test"]) & set(seen))
        vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)
        m = vec.fit_transform(texts["test"] + seen)
        sims = (m[:len(texts["test"])] @ m[len(texts["test"]):].T).toarray()
        best = sims.max(1)
        item = {
            "exact_same_text_in_test_and_train_or_valid": exact,
            "exact_same_text_in_train_and_valid": len(set(texts["train"]) & set(texts["valid"])),
            "repeated_text_inside_test": len(texts["test"]) - len(set(texts["test"])),
            "closest_train_or_valid_sentence": {
                "max_similarity": round(float(best.max()), 3),
                "median_similarity": round(float(np.median(best)), 3),
                "test_sentences_above_0.8": int((best > 0.8).sum()),
                "test_sentences_above_0.6": int((best > 0.6).sum()),
            },
        }
        if lang == "indonesian":
            top = best.argsort()[::-1][:3]
            raw_seen = [r[lang] for r in data["train"]] + [r[lang] for r in data["valid"]]
            item["closest_pairs_to_read"] = [
                {"similarity": round(float(best[i]), 3), "test": data["test"][i][lang],
                 "train_or_valid": raw_seen[int(sims[i].argmax())]} for i in top]
        report["by_language"][lang] = item
    return report


def embed_eval(model, rows, langs):
    """Embed exactly as core/evaluate_languages.py does."""
    return {l: model.encode([PREFIX + r[l] for r in rows], batch_size=16,
                            normalize_embeddings=True, show_progress_bar=False) for l in langs}


def matrix(emb, langs):
    return {a: {b: top1(emb[a], emb[b]) for b in langs if b != a} for a in langs}


def mean_of(pairs, select=None):
    vals = [v for a, row in pairs.items() for b, v in row.items() if select is None or select(a, b)]
    return round(float(np.mean(vals)), 4)


def summarize(pairs):
    """The few numbers people will look at first."""
    out = {
        "mean_local_to_indonesian": mean_of(pairs, lambda a, b: b == "indonesian"),
        "mean_indonesian_to_local": mean_of(pairs, lambda a, b: a == "indonesian"),
        "mean_local_to_local": mean_of(pairs, lambda a, b: "indonesian" not in (a, b)),
        "mean_all_directions": mean_of(pairs),
    }
    if "buginese" in pairs:
        out["buginese_to_indonesian"] = pairs["buginese"]["indonesian"]
        out["indonesian_to_buginese"] = pairs["indonesian"]["buginese"]
        out["mean_buginese_any_direction"] = mean_of(pairs, lambda a, b: "buginese" in (a, b))
    return out


def valid_score(model, rows, langs):
    """Selection score on VALID: mean top-1 over every direction between the
    given languages. Ties are broken by the lower contrastive loss on VALID."""
    import torch
    emb = embed_eval(model, rows, langs)
    acc, losses = [], []
    for a in langs:
        for b in langs:
            if a == b:
                continue
            acc.append(top1(emb[a], emb[b]))
            sims = torch.tensor(emb[a] @ emb[b].T) * 20.0
            losses.append(float(torch.nn.functional.cross_entropy(sims, torch.arange(len(rows)))))
    return round(float(np.mean(acc)), 4), round(float(np.mean(losses)), 4)


def make_batches(avail, train_langs, pairs_mode, batch_size, rng):
    """One pass over the data: every (sentence, local language) once.

    Each item is paired with the same sentence in Indonesian, or (pairs_mode
    "all", half of the time) in another local language. A sentence appears at
    most once per batch, so no batch holds two translations of one sentence as
    false negatives.
    """
    items = [(sid, lang) for lang in train_langs for sid in avail[lang]]
    order = rng.permutation(len(items))
    batches = []
    for k in order:
        sid, lang = items[k]
        for b in batches[-8:]:
            if len(b["sids"]) < batch_size and sid not in b["sids"]:
                break
        else:
            b = {"sids": set(), "rows": []}
            batches.append(b)
        partner = "indonesian"
        if pairs_mode == "all" and rng.random() < 0.5:
            others = [l for l in train_langs if l != lang and sid in avail[l]]
            if others:
                partner = others[rng.randint(len(others))]
        b["sids"].add(sid)
        b["rows"].append((sid, lang, partner))
    out = [b["rows"] for b in batches if len(b["rows"]) >= 2]
    return [out[i] for i in rng.permutation(len(out))]


def run(args):
    import torch
    from sentence_transformers import SentenceTransformer
    torch.set_num_threads(args.threads)
    torch.manual_seed(args.seed)
    rng = np.random.RandomState(args.seed)
    t_start = time.time()

    train_langs = [l for l in args.train_langs.split(",") if l]
    valid_langs = ["indonesian"] + train_langs
    train, valid, test = load("train"), load("valid"), load("test")
    subset = dict(kv.split("=") for kv in args.subset.split(",") if kv)
    keep_order = np.random.RandomState(SUBSET_SEED).permutation(len(train))
    avail = {l: set(int(i) for i in keep_order[:int(subset.get(l, len(train)))]) for l in train_langs}

    model = SentenceTransformer(args.model, device="cpu")
    tok, net = model.tokenizer, model[0].auto_model

    if not args.train_embeddings:
        # The word table is four fifths of the model. With a few hundred sentences
        # most of it is never touched, so we leave it as it is. Saves time and memory.
        net.embeddings.word_embeddings.weight.requires_grad_(False)

    def embed_train(texts):
        """Embed with gradients. Sentences are sorted by length and run in small
        chunks so short sentences are not padded up to the longest one."""
        enc = tok([PREFIX + t for t in texts], truncation=True, max_length=args.max_tokens)
        order = np.argsort([len(x) for x in enc["input_ids"]])
        parts = []
        for i in range(0, len(order), args.chunk):
            idx = order[i:i + args.chunk]
            f = tok.pad({k: [enc[k][j] for j in idx] for k in ("input_ids", "attention_mask")}, return_tensors="pt")
            h = net(**f).last_hidden_state
            mask = f["attention_mask"].unsqueeze(-1).to(h.dtype)
            parts.append((h * mask).sum(1) / mask.sum(1))
        out = torch.cat(parts)[torch.as_tensor(np.argsort(order))]
        return torch.nn.functional.normalize(out, dim=-1)

    history, best = [], None
    steps_done = pairs_seen = 0
    train_seconds = 0.0

    def checkpoint(epoch_float):
        nonlocal best
        model.eval()
        with torch.no_grad():
            acc, loss = valid_score(model, valid, valid_langs)
        model.train()
        history.append({"step": steps_done, "epoch": round(epoch_float, 2), "valid_top1": acc, "valid_loss": loss})
        print(f"  [{args.name}] step {steps_done} epoch {epoch_float:.2f} valid top-1 {acc} loss {loss}", flush=True)
        if best is None or (acc, -loss) > (best["valid_top1"], -best["valid_loss"]):
            best = {"step": steps_done, "epoch": round(epoch_float, 2), "valid_top1": acc, "valid_loss": loss,
                    "state": copy.deepcopy(net.state_dict()) if steps_done else None}

    if args.epochs > 0:
        per_epoch = len(make_batches(avail, train_langs, args.pairs, args.batch_size, np.random.RandomState(0)))
        total = per_epoch * args.epochs
        eval_every = args.eval_every or max(1, per_epoch // 2)
        opt = torch.optim.AdamW([p for p in net.parameters() if p.requires_grad], lr=args.lr, weight_decay=0.01)
        warm = max(1, int(0.1 * total))
        sched = torch.optim.lr_scheduler.LambdaLR(
            opt, lambda s: (s + 1) / warm if s < warm else max(0.0, (total - s) / max(1, total - warm)))
        checkpoint(0.0)  # the untouched model is a candidate too
        model.train()
        for epoch in range(args.epochs):
            for batch in make_batches(avail, train_langs, args.pairs, args.batch_size, rng):
                t0 = time.time()
                a = embed_train([train[sid][lang] for sid, lang, _ in batch])
                b = embed_train([train[sid][partner] for sid, _, partner in batch])
                sims = a @ b.T / args.temperature
                target = torch.arange(len(batch))
                loss = (torch.nn.functional.cross_entropy(sims, target)
                        + torch.nn.functional.cross_entropy(sims.T, target)) / 2
                loss.backward()
                torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0)
                opt.step()
                sched.step()
                opt.zero_grad()
                steps_done += 1
                pairs_seen += len(batch)
                train_seconds += time.time() - t0
                if steps_done % 10 == 0:
                    print(f"  [{args.name}] step {steps_done}/{total} loss {loss.item():.3f} "
                          f"({train_seconds / steps_done:.1f}s per step)", flush=True)
                if steps_done % eval_every == 0 and steps_done < total:
                    checkpoint(steps_done / per_epoch)
        checkpoint(float(args.epochs))
        if best["state"] is not None:
            net.load_state_dict(best["state"])
    model.eval()

    # TEST is touched once, here, with the kept model.
    if args.no_test:  # used while choosing settings, so TEST stays unseen
        pairs = None
    else:
        with torch.no_grad():
            pairs = matrix(embed_eval(model, test, LANGS), LANGS)
    result = {
        "config": {
            "base_model": args.model, "train_langs": train_langs, "pairs": args.pairs,
            "subset": {k: int(v) for k, v in subset.items()},
            "training_pairs": int(sum(len(v) for v in avail.values())) if args.epochs else 0,
            "epochs": args.epochs, "seed": args.seed, "batch_size": args.batch_size, "lr": args.lr,
            "temperature": args.temperature, "max_tokens_in_training": args.max_tokens,
            "word_table_trained": bool(args.train_embeddings),
            "selection": "best mean top-1 on VALID over " + ", ".join(valid_langs),
            "threads": args.threads,
        },
        "steps": steps_done,
        "pairs_shown": pairs_seen,
        "valid_history": history,
        "kept": {k: v for k, v in (best or {}).items() if k != "state"},
        "test": {"n": len(test), "pairs": pairs, "summary": summarize(pairs)} if pairs else None,
        "seconds_training": round(train_seconds),
        "seconds_total": round(time.time() - t_start),
    }
    if args.save and args.epochs > 0:
        path = ROOT / "models" / f"e5-small-nusax-{args.name}"
        model.save(str(path))
        result["saved_to"] = str(path.relative_to(ROOT))
    save_run(args.name, result, Path(args.out))
    print(f"[{args.name}] kept step {result['kept'].get('step', 0)}; "
          f"test summary {(result['test'] or {}).get('summary')}; {result['seconds_total']}s", flush=True)
    return result


def save_run(name, result, out_path=OUT_PATH):
    """Add one run to the results file. Locked, so parallel runs do not clash."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    lock_path = ROOT / "data/cache/finetune_eval.lock"
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with open(lock_path, "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        data = json.loads(out_path.read_text()) if out_path.exists() else {}
        data.setdefault("runs", {})[name] = result
        out_path.write_text(json.dumps(data, indent=1, ensure_ascii=False))


def parser():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--name", required=True, help="name of this run in the results file")
    p.add_argument("--model", default=BASE_MODEL)
    p.add_argument("--train-langs", default=",".join(TARGETS),
                   help="local languages to train on, comma separated. Each is paired with Indonesian.")
    p.add_argument("--pairs", choices=["all", "indonesian"], default="all",
                   help="all: local with Indonesian and local with local. indonesian: local with Indonesian only.")
    p.add_argument("--subset", default="", help="use fewer training sentences for a language, like buginese=100")
    p.add_argument("--epochs", type=int, default=2, help="passes over the training pairs. 0 means no training.")
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--batch-size", type=int, default=32)
    p.add_argument("--lr", type=float, default=5e-5)
    p.add_argument("--temperature", type=float, default=0.05)
    p.add_argument("--max-tokens", type=int, default=64,
                   help="cut training sentences at this many tokens to save time. Testing uses full sentences.")
    p.add_argument("--chunk", type=int, default=8, help="forward pass chunk size inside a batch (speed only)")
    p.add_argument("--train-embeddings", action="store_true", help="also update the word table (slower)")
    p.add_argument("--eval-every", type=int, default=0, help="score on VALID every N steps (default: half a pass)")
    p.add_argument("--threads", type=int, default=6)
    p.add_argument("--no-test", action="store_true", help="skip TEST (for choosing settings on VALID only)")
    p.add_argument("--save", action="store_true", help="save the kept model under models/")
    p.add_argument("--out", default=str(OUT_PATH))
    return p


if __name__ == "__main__":
    run(parser().parse_args())
