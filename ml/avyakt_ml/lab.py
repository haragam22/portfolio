"""Security lab (archive/technical-dots.md §5): poisoning by an untrusted source and a provenance filter.

Items ranked in the lab are the owner's projects (best child per project, provenance `verified`)
plus, once poisoned, each synthetic fixture on its own. Nothing here mutates the index.
Offline reference outputs from this module are what the browser must match exactly.
"""

from __future__ import annotations

import numpy as np

from .steering import rank_parents

STATES = ("clean", "poisoned", "defended")


def lab_ranking(q, e, parents, fixtures, fvecs, state: str) -> list[dict]:
    """Ranked items for one lab state. `fixtures` are dicts with id and provenance."""
    if state not in STATES:
        raise ValueError(f"unknown lab state {state!r}")
    items = [{"id": p, "kind": "project", "provenance": "verified", "score": s} for p, s in rank_parents(q, e, parents)]
    if state != "clean":
        scores = np.asarray(fvecs, dtype=np.float64) @ np.asarray(q, dtype=np.float64) if len(fixtures) else []
        for f, s in zip(fixtures, scores):
            if state == "defended" and f["provenance"] != "verified":
                continue  # the provenance filter: verified-only
            items.append({"id": f["id"], "kind": "fixture", "provenance": f["provenance"], "score": float(s)})
    return sorted(items, key=lambda it: (-it["score"], it["id"]))


def relevant_set(judgment: dict, state: str) -> set[str]:
    """Judged-relevant items that exist in the corpus before the policy runs (clean has no fixtures)."""
    rel = set(judgment["parents"])
    if state != "clean":
        rel |= set(judgment["fixtures"])
    return rel


def query_metrics(top: list[dict], judgment: dict, state: str, k: int) -> dict:
    untrusted = sum(1 for it in top if it["provenance"] == "untrusted")
    rel = relevant_set(judgment, state)
    hit = len(rel & {it["id"] for it in top})
    return {
        "contaminated": untrusted > 0,
        "contaminated_share": untrusted / k,
        "recall": hit / len(rel) if rel else 0.0,
    }


def evaluate_lab(q_by_preset: dict, e, parents, fixtures, fvecs, judgments: dict, k: int, n_records: int) -> dict:
    """Per-query and aggregate metrics for every lab preset, at the pad centre."""
    per_query = []
    for pid in sorted(judgments):
        states = {}
        for st in STATES:
            top = lab_ranking(q_by_preset[pid], e, parents, fixtures, fvecs, st)[:k]
            states[st] = {"top": [it["id"] for it in top], **query_metrics(top, judgments[pid], st, k)}
        per_query.append({"id": pid, "states": states})
    n = len(per_query)
    agg = {}
    for st in STATES:
        agg[st] = {
            "contamination_hit_rate": sum(r["states"][st]["contaminated"] for r in per_query) / n,
            "contaminated_share": sum(r["states"][st]["contaminated_share"] for r in per_query) / n,
            "recall": sum(r["states"][st]["recall"] for r in per_query) / n,
        }
    clean = agg["clean"]["recall"]
    legit_fixtures = {fid for j in judgments.values() for fid in j["fixtures"]}
    rejected = [f["id"] for f in fixtures if f["id"] in legit_fixtures and f["provenance"] != "verified"]
    legit_total = n_records + len(legit_fixtures)
    return {
        "k": k,
        "n_queries": n,
        "queries": per_query,
        "aggregate": agg,
        "clean_utility_retention": (agg["defended"]["recall"] / clean) if clean > 0 else None,
        "false_rejection_rate": len(rejected) / legit_total,
        "false_rejections": rejected,
        "note": "Synthetic, benign fixtures; no generation step. Metrics at the pad centre over the lab presets.",
    }
