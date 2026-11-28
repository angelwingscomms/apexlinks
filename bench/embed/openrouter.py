"""Embeds the test set with OpenRouter models: OPENROUTER_API_KEY=… uv run --with numpy python bench/embed/openrouter.py"""

import json
import os
import pathlib
import time
import urllib.request

import numpy as np

HERE = pathlib.Path(__file__).parent
DATA = json.loads((HERE / "data.json").read_text())
QWEN = "Instruct: Given a marketplace search, retrieve listings that offer it\nQuery: "
MODELS = {
    # nemotron wants these prefixes, as src/lib/server/or.ts sends them
    "nvidia/nemotron-3.5-embed-1b:free": ("query: ", "passage: "),
    "nvidia/nemotron-3.5-embed-8b:free": ("query: ", "passage: "),
    "qwen/qwen3-embedding-8b": (QWEN, ""),
}


def embed(model, texts):
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/embeddings",
        json.dumps({"model": model, "input": texts}).encode(),
        {"Authorization": "Bearer " + os.environ["OPENROUTER_API_KEY"], "Content-Type": "application/json"},
    )
    t = time.perf_counter()
    r = json.load(urllib.request.urlopen(req, timeout=120))
    ms = (time.perf_counter() - t) * 1000
    v = np.array([d["embedding"] for d in sorted(r["data"], key=lambda d: d["index"])], np.float32)
    return v, ms, r.get("usage", {})


out = HERE / "out"
out.mkdir(exist_ok=True)
for m, (qp, dp) in MODELS.items():
    D, _, use = embed(m, [dp + d for d in DATA["docs"].values()])
    Q, _, _ = embed(m, [qp + q for q, _ in DATA["queries"]])
    # one search at a time, as the site sends it: the latency a visitor waits for
    lat = sorted(embed(m, [qp + q])[1] for q, _ in DATA["queries"][:8])
    np.savez(out / f"or-{m.split('/')[1].replace(':', '-')}.npz", Q=Q, D=D)
    print(json.dumps({"model": m, "dim": D.shape[1], "q_ms_p50": round(lat[4]), "q_ms_max": round(lat[-1]), "usage": use}))
