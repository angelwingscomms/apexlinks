"""Scores every out/*.npz on data.json: uv run --with numpy python bench/embed/score.py

hit@1, hit@5, MRR: does a right listing come first, or in the top five.
auc: chance a right (query, listing) pair outscores a wrong one, over every pair. This is
what one global cutoff like MIN = 0.22 depends on.
cut f1: the best F1 any single cutoff reaches, and that cutoff.
empty auc: chance an answerable search's best score beats a search with no answer, so
"nothing here yet" can be told apart from a weak match.
"""

import json
import pathlib

import numpy as np

HERE = pathlib.Path(__file__).parent
DATA = json.loads((HERE / "data.json").read_text())
ids = list(DATA["docs"])


def auc(pos, neg):
    pos, neg = np.asarray(pos), np.asarray(neg)
    return float((pos[:, None] > neg[None, :]).mean() + 0.5 * (pos[:, None] == neg[None, :]).mean())


def score(Q, D):
    Q = Q / np.linalg.norm(Q, axis=1, keepdims=True)
    D = D / np.linalg.norm(D, axis=1, keepdims=True)
    S = Q @ D.T
    h1 = h5 = rr = n = 0
    pos, neg, top_ans, top_none = [], [], [], []
    for i, (_, rel) in enumerate(DATA["queries"]):
        order = np.argsort(-S[i])
        rel_idx = {ids.index(r) for r in rel}
        for j in range(len(ids)):
            (pos if j in rel_idx else neg).append(S[i, j])
        if not rel:
            top_none.append(S[i, order[0]])
            continue
        top_ans.append(max(S[i, j] for j in rel_idx))
        rank = next(k for k, j in enumerate(order) if j in rel_idx)
        n += 1
        h1 += rank == 0
        h5 += rank < 5
        rr += 1 / (rank + 1)
    best = (0, 0)
    for t in np.linspace(min(pos), max(pos), 200):
        tp = sum(p >= t for p in pos)
        fp = sum(x >= t for x in neg)
        f1 = 2 * tp / (2 * tp + fp + (len(pos) - tp))
        best = max(best, (f1, t))
    return {
        "hit@1": round(h1 / n, 3),
        "hit@5": round(h5 / n, 3),
        "mrr": round(rr / n, 3),
        "auc": round(auc(pos, neg), 3),
        "cut_f1": round(best[0], 3),
        "cut": round(float(best[1]), 3),
        "empty_auc": round(auc(top_ans, top_none), 3),
    }


for f in sorted((HERE / "out").glob("*.npz")):
    z = np.load(f)
    r = score(z["Q"].astype(np.float32), z["D"].astype(np.float32))
    # the 8B model may be cut to 2048 dims (the size apexlinks stores) if re-normalised
    if z["Q"].shape[1] > 2048:
        r2 = score(z["Q"][:, :2048].astype(np.float32), z["D"][:, :2048].astype(np.float32))
        r["hit@1@2048"] = r2["hit@1"]
        r["mrr@2048"] = r2["mrr"]
    print(f"{f.stem:40s}", json.dumps(r))
