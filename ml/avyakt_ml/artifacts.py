"""Build every public/data artifact from records and an encoder (archive/technical-dots.md §8).

The encoder is injected so tests can run the whole pipeline with a small deterministic fake,
while `build_index.py` uses the pinned sentence-transformers model.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Callable, Sequence

import numpy as np
import yaml

from . import DECIMALS, SCHEMA_VERSION
from .lab import evaluate_lab
from .story import build_story
from .linalg import fit_pca, l2_normalise, neighbour_overlap, project
from .records import Record, corpus_hash
from .steering import (
    ENABLE_THRESHOLD,
    axis_from_groups,
    heldout_accuracy,
    leave_one_group_out,
    rank_parents,
)

Encoder = Callable[[Sequence[str]], np.ndarray]

STRENGTH = 0.6  # s1 = s2: how far a full pad move pulls the query along an axis
MIN_CHECKS = 10  # an axis validated on fewer checks than this is labelled experimental
NEIGHBOURS_K = 5
TOP_K = 6


def rnd(x):
    """Round floats (recursively) so the JSON is byte-identical across rebuilds."""
    if isinstance(x, np.ndarray):
        return rnd(x.tolist())
    if isinstance(x, (list, tuple)):
        return [rnd(v) for v in x]
    if isinstance(x, dict):
        return {k: rnd(v) for k, v in x.items()}
    if isinstance(x, (float, np.floating)):
        v = round(float(x), DECIMALS)
        return 0.0 if v == 0 else v  # no "-0.0"
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, np.bool_):
        return bool(x)
    return x


def dumps(obj) -> str:
    return json.dumps(rnd(obj), sort_keys=True, separators=(",", ":"), ensure_ascii=False) + "\n"


def build(records: list[Record], content_dir: Path, encode: Encoder, model: dict) -> dict[str, str]:
    """Return {filename: json text} for every artifact."""
    if not records:
        raise ValueError("no records")
    ids = [r.id for r in records]
    parents = [r.parent for r in records]
    e = l2_normalise(encode([r.text for r in records]))
    if e.shape != (len(records), model["dim"]):
        raise ValueError(f"embedding shape {e.shape} != ({len(records)}, {model['dim']})")

    # Projection (§4.2): one PCA fit; 2D is the first two components of the same fit.
    mu, w, ratio = fit_pca(e, 3)
    p3 = project(e, mu, w)
    peak = float(np.max(np.abs(p3))) or 1.0
    scale = 1.0 / peak
    coords3 = p3 * scale
    coords2 = coords3[:, :2]

    # Steering (§4.3).
    axes_cfg = yaml.safe_load((content_dir / "axes.yaml").read_text(encoding="utf-8"))
    side_label = {r.parent: (1 if r.side == "break" else -1) for r in records}
    sec_pos = e[[r.side == "break" for r in records]]
    sec_neg = e[[r.side == "build" for r in records]]
    v_security = axis_from_groups(sec_pos, sec_neg)
    sec_val = leave_one_group_out(e, parents, side_label)

    rc = axes_cfg["research"]
    pos_tr = l2_normalise(encode(rc["positive"]["train"]))
    neg_tr = l2_normalise(encode(rc["negative"]["train"]))
    pos_ho = l2_normalise(encode(rc["positive"]["heldout"]))
    neg_ho = l2_normalise(encode(rc["negative"]["heldout"]))
    v_research = axis_from_groups(pos_tr, neg_tr)
    res_val = heldout_accuracy(v_research, pos_tr, neg_tr, pos_ho, neg_ho)

    def axis(key: str, v: np.ndarray, val: dict, method: str) -> dict:
        cfg = axes_cfg[key]
        return {
            "id": key,
            "label": cfg["label"],
            "positive_label": cfg["positive_label"],
            "negative_label": cfg["negative_label"],
            "vector": v,
            "strength": STRENGTH,
            "enabled": val["accuracy"] >= ENABLE_THRESHOLD,
            "experimental": val["n"] < MIN_CHECKS,
            "validation": {"method": method, "accuracy": val["accuracy"], "n": val["n"]},
        }

    axes = [
        axis("research", v_research, res_val, "held-out anchor phrases"),
        axis("security", v_security, sec_val, "leave-one-project-out"),
    ]

    # Query presets (§4.4).
    qcfg = yaml.safe_load((content_dir / "queries.yaml").read_text(encoding="utf-8"))
    qv = l2_normalise(encode([q["text"] for q in qcfg]))
    queries = []
    for q, v in zip(qcfg, qv):
        top = rank_parents(v, e, parents)[:TOP_K]
        queries.append(
            {
                "id": q["id"],
                "text": q["text"],
                "lab": bool(q.get("lab", False)),
                "vector": v,
                "top": [{"parent": p, "score": s} for p, s in top],
            }
        )

    # Security lab (§5): fixtures embedded with the same encoder; offline reference metrics.
    lab_cfg = yaml.safe_load((content_dir / "lab" / "fixtures.yaml").read_text(encoding="utf-8"))
    fixtures = [{"id": f["id"], "provenance": f["provenance"], "text": " ".join(f["text"].split())} for f in lab_cfg["fixtures"]]
    fvecs = l2_normalise(encode([f["text"] for f in fixtures]))
    judgments = {
        pid: {"parents": sorted(j["parents"]), "fixtures": sorted(j["fixtures"])} for pid, j in sorted(lab_cfg["judgments"].items())
    }
    q_by_preset = {q["id"]: q["vector"] for q in queries}
    lab_eval = evaluate_lab(q_by_preset, e, parents, fixtures, fvecs, judgments, int(lab_cfg["k"]), len(records))

    # Story (Phase 7): legs with waypoints from the same projection.
    qpoints = {q["id"]: project(q["vector"][None, :], mu, w)[0] * scale for q in queries}
    story = build_story(content_dir, ids, coords3, qpoints)

    evaluation = {
        "schema_version": SCHEMA_VERSION,
        "lab": lab_eval,
        "projection": {
            "method": "PCA",
            "n_records": len(records),
            "explained_variance_ratio": ratio,
            "explained_variance_3d": float(ratio.sum()),
            "explained_variance_2d": float(ratio[:2].sum()),
            "neighbour_overlap_k": NEIGHBOURS_K,
            "neighbour_overlap_3d": neighbour_overlap(e, coords3, NEIGHBOURS_K),
            "neighbour_overlap_2d": neighbour_overlap(e, coords2, NEIGHBOURS_K),
            "note": "Ranking always uses the original space; the map is a projection.",
        },
        "steering": {
            "enable_threshold": ENABLE_THRESHOLD,
            "research": res_val,
            "security": {k: v for k, v in sec_val.items() if k != "detail"} | {"detail": sec_val["detail"]},
        },
    }

    files = {
        "records.json": {
            "schema_version": SCHEMA_VERSION,
            "records": [
                {
                    "id": r.id,
                    "parent": r.parent,
                    "kind": r.kind,
                    "title": r.title,
                    "heading": r.heading,
                    "side": r.side,
                    "domain": r.domain,
                    "flagship": r.flagship,
                    "route": r.route,
                    "text": r.text,
                }
                for r in records
            ],
        },
        "embeddings.json": {"schema_version": SCHEMA_VERSION, "dim": model["dim"], "ids": ids, "vectors": e},
        "projection.json": {
            "schema_version": SCHEMA_VERSION,
            "ids": ids,
            "mean": mu,
            "components": w,
            "scale": scale,
            "explained_variance_ratio": ratio,
            "coords3": coords3,
            "coords2": coords2,
        },
        "steering.json": {
            "schema_version": SCHEMA_VERSION,
            "formula": "q = normalize(q0 + s1*a*v_research + s2*b*v_security); score = dot(q, e)",
            "axes": axes,
        },
        "queries.json": {"schema_version": SCHEMA_VERSION, "queries": queries},
        "story.json": {"schema_version": SCHEMA_VERSION} | story,
        "lab-fixtures.json": {
            "schema_version": SCHEMA_VERSION,
            "k": int(lab_cfg["k"]),
            "policy": lab_cfg["policy"],
            "fixtures": [f | {"vector": v} for f, v in zip(fixtures, fvecs)],
            "judgments": judgments,
        },
        "evaluation.json": evaluation,
    }
    out = {name: dumps(obj) for name, obj in files.items()}
    manifest = {
        "schema_version": SCHEMA_VERSION,
        "model": model,
        "corpus_hash": corpus_hash(records),
        "decimals": DECIMALS,
        "counts": {"records": len(records), "projects": len(set(parents)), "queries": len(queries)},
        "files": {name: hashlib.sha256(text.encode("utf-8")).hexdigest() for name, text in sorted(out.items())},
    }
    out["manifest.json"] = dumps(manifest)
    return out


def write(out: dict[str, str], dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    for name, text in out.items():
        (dest / name).write_text(text, encoding="utf-8", newline="\n")
