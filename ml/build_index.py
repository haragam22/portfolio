"""Build public/data/*.json from content/ with the pinned embedding model.

Usage (repo root, with the ML venv):
    ml/.venv/Scripts/python ml/build_index.py            # write public/data
    ml/.venv/Scripts/python ml/build_index.py --check    # rebuild in memory, fail if it differs
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

from avyakt_ml import MODEL_DIM, MODEL_ID, MODEL_REVISION  # noqa: E402
from avyakt_ml.artifacts import build, write  # noqa: E402
from avyakt_ml.records import load_records  # noqa: E402
from avyakt_ml.schema import NAMES, validate_set  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]


def model_encoder():
    import torch
    from sentence_transformers import SentenceTransformer

    torch.manual_seed(0)
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    model = SentenceTransformer(MODEL_ID, revision=MODEL_REVISION, device="cpu")

    def encode(texts):
        return np.asarray(
            model.encode(list(texts), batch_size=16, convert_to_numpy=True, normalize_embeddings=False, show_progress_bar=False),
            dtype=np.float64,
        )

    return encode


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="fail if a rebuild differs from public/data")
    args = ap.parse_args()

    records = load_records(ROOT / "content")
    model = {"id": MODEL_ID, "revision": MODEL_REVISION, "dim": MODEL_DIM}
    out = build(records, ROOT / "content", model_encoder(), model)
    errors = validate_set({n: json.loads(out[f"{n}.json"]) for n in NAMES}, out)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    dest = ROOT / "public" / "data"
    if args.check:
        diff = [n for n, t in out.items() if not (dest / n).exists() or (dest / n).read_text(encoding="utf-8") != t]
        print("identical" if not diff else f"differs: {diff}")
        return 1 if diff else 0
    write(out, dest)
    print(f"wrote {len(out)} files for {len(records)} records to {dest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
