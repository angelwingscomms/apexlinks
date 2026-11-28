"""Speed, cost and accuracy of nvidia/Nemotron-3-Embed-8B-BF16 on Modal GPUs.

    modal run bench/embed/modal_bench.py --gpus L4,H100!
Writes bench/embed/out/<gpu>.npz (query and doc vectors) and prints timings as JSON.
"""

import json
import pathlib
import time

import modal

MODEL = "nvidia/Nemotron-3-Embed-8B-BF16"
HERE = pathlib.Path(__file__).parent
DATA = json.loads((HERE / "data.json").read_text())

cache = modal.Volume.from_name("hf-cache", create_if_missing=True)
image = (
    modal.Image.debian_slim(python_version="3.12")
    .uv_pip_install("vllm==0.25.0", "huggingface_hub[hf_xet]", "numpy")
    .env({"HF_HOME": "/cache", "VLLM_LOGGING_LEVEL": "WARNING"})
    # the script runs from /root in the container, so the test set goes beside it
    .add_local_file(HERE / "data.json", "/root/data.json")
)
app = modal.App("embed-bench", image=image)


@app.function(volumes={"/cache": cache}, timeout=1800, cpu=4)
def fetch():
    from huggingface_hub import snapshot_download

    t = time.time()
    snapshot_download(MODEL)
    cache.commit()
    return round(time.time() - t, 1)


@app.function(volumes={"/cache": cache}, timeout=1500, gpu="L4")
def bench(fp8: bool):
    import numpy as np
    from vllm import LLM

    t0 = time.time()
    llm = LLM(
        model=MODEL,
        dtype="bfloat16",
        max_model_len=1024,
        gpu_memory_utilization=0.92,
        enforce_eager=False,
        **({"quantization": "fp8_per_tensor"} if fp8 else {}),
    )
    load = time.time() - t0
    emb = lambda xs: np.array([o.outputs.embedding for o in llm.embed(xs, use_tqdm=False)], np.float32)

    docs = list(DATA["docs"].values())
    qs = [q for q, _ in DATA["queries"]]
    D = emb(["passage: " + d for d in docs])
    Q = emb(["query: " + q for q in qs])

    # one search at a time, the way a site's search box arrives
    lat = []
    for q in qs[:40]:
        t = time.perf_counter()
        emb(["query: " + q])
        lat.append((time.perf_counter() - t) * 1000)

    # a bulk re-embed of every listing: 4096 passages
    tok = llm.get_tokenizer()
    bulk = ["passage: " + docs[i % len(docs)] + f" Listing {i}." for i in range(4096)]
    ntok = sum(len(tok(x)["input_ids"]) for x in bulk)
    t = time.perf_counter()
    emb(bulk)
    secs = time.perf_counter() - t

    return {
        "load_s": round(load, 1),
        "q_ms_p50": round(float(np.percentile(lat, 50)), 1),
        "q_ms_p95": round(float(np.percentile(lat, 95)), 1),
        "bulk_tok_s": round(ntok / secs),
        "bulk_tokens": ntok,
        "dim": int(D.shape[1]),
        "Q": Q.astype(np.float16).tobytes(),
        "D": D.astype(np.float16).tobytes(),
    }


@app.local_entrypoint()
def main(gpus: str = "L4", fp8: bool = True, skip_fetch: bool = False):
    import numpy as np

    if not skip_fetch:
        print("download s", fetch.remote())
    out = HERE / "out"
    out.mkdir(exist_ok=True)
    for g in gpus.split(","):
        t = time.time()
        r = bench.with_options(gpu=g).remote(fp8)
        r["wall_s"] = round(time.time() - t, 1)
        d = r.pop("dim")
        Q = np.frombuffer(r.pop("Q"), np.float16).reshape(-1, d)
        D = np.frombuffer(r.pop("D"), np.float16).reshape(-1, d)
        name = g.rstrip("!") + ("-fp8" if fp8 else "-bf16")
        np.savez(out / f"modal-{name}.npz", Q=Q, D=D)
        print(json.dumps({"gpu": name, **r}))
