"""Normalisation, PCA projection and neighbour overlap (archive/technical-dots.md §4.1, §4.2). NumPy only."""

from __future__ import annotations

import numpy as np


def l2_normalise(x: np.ndarray) -> np.ndarray:
    """Row-wise L2 normalisation in float64. Rejects NaN/inf and zero vectors."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim != 2:
        raise ValueError("expected a 2-D array")
    if not np.all(np.isfinite(x)):
        raise ValueError("non-finite values in embeddings")
    norms = np.linalg.norm(x, axis=1, keepdims=True)
    if np.any(norms < 1e-12):
        raise ValueError("zero vector in embeddings")
    return x / norms


def fit_pca(x: np.ndarray, k: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return (mean, components k×D, explained_variance_ratio k).

    Components have a deterministic sign: the entry with the largest absolute value is positive.
    """
    x = np.asarray(x, dtype=np.float64)
    mu = x.mean(axis=0)
    centred = x - mu
    _, s, vt = np.linalg.svd(centred, full_matrices=False)
    w = vt[:k].copy()
    for i in range(w.shape[0]):
        j = int(np.argmax(np.abs(w[i])))
        if w[i, j] < 0:
            w[i] = -w[i]
    var = s**2
    ratio = var[:k] / var.sum() if var.sum() > 0 else np.zeros(k)
    return mu, w, ratio


def project(x: np.ndarray, mu: np.ndarray, w: np.ndarray) -> np.ndarray:
    """project(x) = W @ (x - mu), row-wise."""
    return (np.asarray(x, dtype=np.float64) - mu) @ w.T


def project_direction(v: np.ndarray, w: np.ndarray) -> np.ndarray:
    """project_direction(v) = W @ v (no mean shift)."""
    return w @ np.asarray(v, dtype=np.float64)


def top_k_cosine(e: np.ndarray, i: int, k: int) -> list[int]:
    scores = e @ e[i]
    order = sorted((j for j in range(len(e)) if j != i), key=lambda j: (-scores[j], j))
    return order[:k]


def top_k_euclidean(p: np.ndarray, i: int, k: int) -> list[int]:
    d = np.linalg.norm(p - p[i], axis=1)
    order = sorted((j for j in range(len(p)) if j != i), key=lambda j: (d[j], j))
    return order[:k]


def neighbour_overlap(e: np.ndarray, p: np.ndarray, k: int) -> float:
    """Mean fraction of each point's k cosine neighbours (original space) kept in the projection."""
    n = len(e)
    if n <= 1:
        return 1.0
    k = min(k, n - 1)
    total = 0.0
    for i in range(n):
        total += len(set(top_k_cosine(e, i, k)) & set(top_k_euclidean(p, i, k))) / k
    return total / n
