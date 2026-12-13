"""JSON Schemas for public/data artifacts, plus value checks JSON Schema cannot express."""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path

from jsonschema import Draft202012Validator

SCHEMAS = Path(__file__).resolve().parents[1] / "schemas"
NAMES = ["manifest", "records", "embeddings", "projection", "steering", "queries", "lab-fixtures", "story", "evaluation"]


def validate_file(name: str, data: dict) -> list[str]:
    schema = json.loads((SCHEMAS / f"{name}.schema.json").read_text(encoding="utf-8"))
    return [f"{name}: {e.message} at {list(e.absolute_path)}" for e in Draft202012Validator(schema).iter_errors(data)]


def _norm(v: list[float]) -> float:
    return math.sqrt(sum(x * x for x in v))


def _unit(v: list[float]) -> bool:
    """Finite and unit length. NaN-safe: NaN fails (abs(nan - 1) > tol is False, so test the positive)."""
    if not all(math.isfinite(x) for x in v):
        return False
    return abs(_norm(v) - 1) <= 1e-4


def _finite(rows) -> bool:
    if isinstance(rows, list):
        return all(_finite(r) for r in rows)
    return isinstance(rows, (int, float)) and math.isfinite(rows)


def validate_set(data: dict[str, dict], texts: dict[str, str] | None = None) -> list[str]:
    """Schema + cross-file checks: ids line up, dims match, numbers finite, vectors unit length.

    With `texts` ({filename: exact file text}), also checks every manifest file hash.
    """
    errors: list[str] = []
    for name in NAMES:
        errors += validate_file(name, data[name])
    if errors:
        return errors
    dim = data["manifest"]["model"]["dim"]
    ids = [r["id"] for r in data["records"]["records"]]
    if len(ids) != len(set(ids)):
        errors.append("records: duplicate ids")
    if data["embeddings"]["ids"] != ids or data["projection"]["ids"] != ids:
        errors.append("ids differ between records, embeddings and projection")
    for i, v in enumerate(data["embeddings"]["vectors"]):
        if len(v) != dim:
            errors.append(f"embeddings[{i}]: dim {len(v)} != {dim}")
        elif not _unit(v):
            errors.append(f"embeddings[{i}]: not a finite unit vector")
    for key, width in (("coords3", 3), ("coords2", 2)):
        rows = data["projection"][key]
        if len(rows) != len(ids) or any(len(r) != width for r in rows):
            errors.append(f"projection.{key}: wrong shape")
    if len(data["projection"]["mean"]) != dim or any(len(c) != dim for c in data["projection"]["components"]):
        errors.append("projection: mean/components dim mismatch")
    for key in ("mean", "components", "coords3", "coords2", "explained_variance_ratio", "scale"):
        if not _finite(data["projection"][key]):
            errors.append(f"projection.{key}: not finite")
    for ax in data["steering"]["axes"]:
        if len(ax["vector"]) != dim or not _unit(ax["vector"]):
            errors.append(f"steering.{ax['id']}: not a unit vector of dim {dim}")
    parents = {r["parent"] for r in data["records"]["records"]}
    for q in data["queries"]["queries"]:
        if len(q["vector"]) != dim or not _unit(q["vector"]):
            errors.append(f"queries.{q['id']}: not a unit vector")
        if any(t["parent"] not in parents for t in q["top"]):
            errors.append(f"queries.{q['id']}: unknown parent in top")
    lab = data["lab-fixtures"]
    fids = [f["id"] for f in lab["fixtures"]]
    if len(fids) != len(set(fids)) or set(fids) & set(ids):
        errors.append("lab-fixtures: duplicate ids or ids that clash with records")
    for f in lab["fixtures"]:
        if len(f["vector"]) != dim or not _unit(f["vector"]):
            errors.append(f"lab-fixtures.{f['id']}: not a unit vector")
    presets = {q["id"] for q in data["queries"]["queries"]}
    for pid, j in lab["judgments"].items():
        if pid not in presets or any(p not in parents for p in j["parents"]) or any(x not in fids for x in j["fixtures"]):
            errors.append(f"lab-fixtures.judgments.{pid}: unknown preset, parent or fixture")
    presets_all = {q["id"] for q in data["queries"]["queries"]}
    for leg in data["story"]["legs"]:
        st = leg["state"]
        if (st["preset"] is not None and st["preset"] not in presets_all) or (st["sel"] is not None and st["sel"] not in parents):
            errors.append(f"story.{leg['id']}: unknown preset or selection")
        if not _finite(leg["target"]):
            errors.append(f"story.{leg['id']}: target not finite")
    if texts is not None:
        for name, digest in data["manifest"]["files"].items():
            if name not in texts or hashlib.sha256(texts[name].encode("utf-8")).hexdigest() != digest:
                errors.append(f"manifest: hash mismatch for {name}")
    return errors
