"""Steering axes and query steering (archive/technical-dots.md §4.3)."""

from __future__ import annotations

import numpy as np

from .linalg import l2_normalise

ENABLE_THRESHOLD = 0.75  # held-out sign accuracy needed for an axis to be enabled


def unit(v: np.ndarray) -> np.ndarray:
    n = float(np.linalg.norm(v))
    if n < 1e-12:
        raise ValueError("degenerate axis (zero difference of means)")
    return v / n


def axis_from_groups(pos: np.ndarray, neg: np.ndarray) -> np.ndarray:
    """v = normalize(mean(pos) - mean(neg))."""
    if len(pos) == 0 or len(neg) == 0:
        raise ValueError("both anchor groups need at least one vector")
    return unit(np.asarray(pos, np.float64).mean(axis=0) - np.asarray(neg, np.float64).mean(axis=0))


def side_of(x: np.ndarray, pos: np.ndarray, neg: np.ndarray, v: np.ndarray) -> float:
    """Signed position of x along v, measured from the midpoint of the two group means."""
    mid = (np.asarray(pos).mean(axis=0) + np.asarray(neg).mean(axis=0)) / 2
    return float(np.dot(np.asarray(x) - mid, v))


def leave_one_group_out(e: np.ndarray, groups: list[str], labels: dict[str, int]) -> dict:
    """For each group (project) g: build the axis without g's vectors, check g's mean lands on its side.

    labels maps group -> +1 (positive) or -1 (negative).
    """
    names = sorted(labels)
    groups_arr = np.array(groups)
    correct = 0
    detail = []
    for g in names:
        keep = groups_arr != g
        pos = e[keep & np.isin(groups_arr, [n for n in names if labels[n] > 0])]
        neg = e[keep & np.isin(groups_arr, [n for n in names if labels[n] < 0])]
        v = axis_from_groups(pos, neg)
        s = side_of(e[groups_arr == g].mean(axis=0), pos, neg, v)
        ok = (s > 0) == (labels[g] > 0)
        correct += int(ok)
        detail.append({"group": g, "expected": labels[g], "score": s, "correct": ok})
    return {"accuracy": correct / len(names), "n": len(names), "detail": detail}


def heldout_accuracy(v: np.ndarray, pos_train: np.ndarray, neg_train: np.ndarray, pos_held: np.ndarray, neg_held: np.ndarray) -> dict:
    checks = [(x, 1) for x in pos_held] + [(x, -1) for x in neg_held]
    correct = sum(int((side_of(x, pos_train, neg_train, v) > 0) == (lab > 0)) for x, lab in checks)
    return {"accuracy": correct / len(checks), "n": len(checks)}


def steer(q0: np.ndarray, a: float, b: float, v_research: np.ndarray, v_security: np.ndarray, s1: float, s2: float) -> np.ndarray:
    """q = normalize(q0 + s1·a·v_research + s2·b·v_security), with (a, b) in [-1, 1]."""
    a = float(np.clip(a, -1, 1))
    b = float(np.clip(b, -1, 1))
    q = np.asarray(q0, np.float64) + s1 * a * v_research + s2 * b * v_security
    return l2_normalise(q[None, :])[0]


def rank_parents(q: np.ndarray, e: np.ndarray, parents: list[str]) -> list[tuple[str, float]]:
    """Cosine score per record, aggregated by parent (best child), sorted with a stable tie-break."""
    scores = e @ q
    best: dict[str, float] = {}
    for p, s in zip(parents, scores):
        if p not in best or s > best[p]:
            best[p] = float(s)
    return sorted(best.items(), key=lambda kv: (-kv[1], kv[0]))
