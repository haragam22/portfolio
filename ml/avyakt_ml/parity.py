"""Reference outputs for the browser engine's parity tests (implementation.md Phase 4).

Computed from the committed public/data files (the same rounded numbers the browser loads),
with the same functions the pipeline uses, so the TypeScript engine can be checked against
Python for steered rankings and projected points at many pad positions.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np

from .artifacts import dumps
from .linalg import project
from .steering import rank_parents, steer

# Pad positions checked for every preset; the last two are outside [-1, 1] to pin clamping.
PADS = [(a, b) for a in (-1.0, -0.5, 0.0, 0.5, 1.0) for b in (-1.0, -0.5, 0.0, 0.5, 1.0)] + [(1.5, -2.0), (-3.0, 0.25)]


def _load(data_dir: Path, name: str) -> dict:
    return json.loads((data_dir / f"{name}.json").read_text(encoding="utf-8"))


def build_parity(data_dir: Path) -> str:
    records = _load(data_dir, "records")["records"]
    emb = _load(data_dir, "embeddings")
    proj = _load(data_dir, "projection")
    axes = {a["id"]: a for a in _load(data_dir, "steering")["axes"]}
    queries = _load(data_dir, "queries")["queries"]

    e = np.asarray(emb["vectors"], dtype=np.float64)
    parents = [r["parent"] for r in records]
    mu = np.asarray(proj["mean"], dtype=np.float64)
    w = np.asarray(proj["components"], dtype=np.float64)
    scale = float(proj["scale"])
    zero = np.zeros(e.shape[1])
    v_r = np.asarray(axes["research"]["vector"], dtype=np.float64) if axes["research"]["enabled"] else zero
    v_s = np.asarray(axes["security"]["vector"], dtype=np.float64) if axes["security"]["enabled"] else zero
    s1 = float(axes["research"]["strength"])
    s2 = float(axes["security"]["strength"])

    cases = []
    for q in queries:
        q0 = np.asarray(q["vector"], dtype=np.float64)
        for a, b in PADS:
            qs = steer(q0, a, b, v_r, v_s, s1, s2)
            point = project(qs[None, :], mu, w)[0] * scale
            cases.append(
                {
                    "preset": q["id"],
                    "steer": [a, b],
                    "top": [{"parent": p, "score": s} for p, s in rank_parents(qs, e, parents)],
                    "point3": point,
                }
            )
    coords3 = project(e, mu, w) * scale
    return dumps({"source": "ml/parity_fixture.py from public/data", "coords3": coords3, "cases": cases})
