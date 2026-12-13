"""Phase 3 gate: normalisation, PCA mapping, steering maths, schema checks, reproducibility.

These run in CI without the embedding model: a small deterministic fake encoder stands in for it.
The committed public/data artifacts (built with the real model) are checked separately below.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

import numpy as np
import pytest

from avyakt_ml import MODEL_DIM, MODEL_ID, MODEL_REVISION
from avyakt_ml.artifacts import build, dumps
from avyakt_ml.linalg import fit_pca, l2_normalise, neighbour_overlap, project, project_direction
from avyakt_ml.records import clean_markdown, corpus_hash, load_records, slug
from avyakt_ml.schema import NAMES, validate_set
from avyakt_ml.steering import (
    axis_from_groups,
    heldout_accuracy,
    leave_one_group_out,
    rank_parents,
    side_of,
    steer,
)

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"
DATA = ROOT / "public" / "data"
FAKE_DIM = 16


def fake_encode(texts):
    """Deterministic stand-in: a vector seeded from each text's SHA-256."""
    out = []
    for t in texts:
        seed = int.from_bytes(hashlib.sha256(t.encode("utf-8")).digest()[:8], "little")
        out.append(np.random.default_rng(seed).normal(size=FAKE_DIM))
    return np.array(out)


FAKE_MODEL = {"id": "fake", "revision": "0" * 40, "dim": FAKE_DIM}


# --- normalisation -------------------------------------------------------------------------


def test_l2_normalise_gives_unit_rows():
    x = l2_normalise(np.array([[3.0, 4.0], [0.0, 2.0]]))
    assert np.allclose(np.linalg.norm(x, axis=1), 1)
    assert np.allclose(x[0], [0.6, 0.8])


@pytest.mark.parametrize(
    "bad",
    [np.array([[0.0, 0.0]]), np.array([[np.nan, 1.0]]), np.array([[np.inf, 1.0]]), np.array([1.0, 2.0])],
)
def test_l2_normalise_rejects_zero_nan_inf_and_wrong_rank(bad):
    with pytest.raises(ValueError):
        l2_normalise(bad)


# --- PCA mapping ---------------------------------------------------------------------------


def test_pca_recovers_dominant_direction_with_deterministic_sign():
    rng = np.random.default_rng(1)
    t = rng.normal(size=(200, 1))
    x = np.hstack([5 * t, 0.1 * rng.normal(size=(200, 2))])
    mu, w, ratio = fit_pca(x, 2)
    assert np.allclose(np.abs(w[0]), [1, 0, 0], atol=0.01)
    assert w[0, 0] > 0  # sign rule: largest-magnitude entry positive
    assert ratio[0] > 0.99
    _, w2, _ = fit_pca(-x + 7, 2)  # same spread, flipped data -> same sign-normalised axes
    assert np.allclose(np.abs(w2), np.abs(w), atol=1e-9)
    assert w2[0, 0] > 0


def test_project_and_project_direction_follow_the_formulas():
    mu = np.array([1.0, 1.0, 1.0])
    w = np.array([[1.0, 0, 0], [0, 1.0, 0]])
    assert np.allclose(project(np.array([[2.0, 3.0, 4.0]]), mu, w), [[1.0, 2.0]])
    assert np.allclose(project_direction(np.array([2.0, 3.0, 4.0]), w), [2.0, 3.0])


def test_neighbour_overlap_is_one_for_an_isometric_projection():
    e = l2_normalise(np.random.default_rng(2).normal(size=(12, 3)))
    assert neighbour_overlap(e, e, 3) == pytest.approx(1.0)


# --- steering maths ------------------------------------------------------------------------


def test_axis_is_normalised_difference_of_means():
    v = axis_from_groups(np.array([[1.0, 0.0], [1.0, 0.2]]), np.array([[0.0, 0.1]]))
    assert np.isclose(np.linalg.norm(v), 1)
    assert v[0] > 0.99


def test_axis_rejects_degenerate_groups():
    with pytest.raises(ValueError):
        axis_from_groups(np.array([[1.0, 0.0]]), np.array([[1.0, 0.0]]))
    with pytest.raises(ValueError):
        axis_from_groups(np.zeros((0, 2)), np.array([[1.0, 0.0]]))


def test_steer_formula_and_clamping():
    q0 = np.array([1.0, 0.0, 0.0])
    vr = np.array([0.0, 1.0, 0.0])
    vs = np.array([0.0, 0.0, 1.0])
    q = steer(q0, 1, 0, vr, vs, 0.6, 0.6)
    assert np.allclose(q, l2_normalise(np.array([[1.0, 0.6, 0.0]]))[0])
    assert np.allclose(steer(q0, 5, -9, vr, vs, 0.6, 0.6), steer(q0, 1, -1, vr, vs, 0.6, 0.6))
    assert np.allclose(steer(q0, 0, 0, vr, vs, 0.6, 0.6), q0)


def test_rank_parents_takes_best_child_and_breaks_ties_by_id():
    e = np.array([[1.0, 0], [0.5, 0.5], [0, 1.0], [0, 1.0]])
    ranked = rank_parents(np.array([1.0, 0]), e, ["a", "b", "b", "c"])
    assert ranked[0] == ("a", 1.0)
    assert [p for p, _ in ranked] == ["a", "b", "c"]
    tie = rank_parents(np.array([0.0, 1.0]), e, ["z", "y", "b", "a"])
    assert [p for p, _ in tie][:2] == ["a", "b"]


def test_leave_one_group_out_really_leaves_the_group_out():
    # p3 is labelled positive but sits on the negative side; it has many rows. If p3's own rows
    # were used to build its axis they would drag the positive mean towards it and hide the miss.
    rows, groups = [], []
    for g, x, n in [("p1", 1.0, 1), ("p2", 1.0, 1), ("p3", -0.5, 10), ("n1", -1.0, 1), ("n2", -1.0, 1), ("n3", -1.0, 1)]:
        rows += [[x, 0.0]] * n
        groups += [g] * n
    labels = {"p1": 1, "p2": 1, "p3": 1, "n1": -1, "n2": -1, "n3": -1}
    res = leave_one_group_out(np.array(rows), groups, labels)
    by = {d["group"]: d for d in res["detail"]}
    assert by["p3"]["correct"] is False
    assert res["accuracy"] == pytest.approx(5 / 6)


def test_side_of_and_heldout_accuracy():
    pos = np.array([[2.0, 0.0]])
    neg = np.array([[0.0, 0.0]])
    v = axis_from_groups(pos, neg)
    assert side_of(np.array([1.5, 0.0]), pos, neg, v) == pytest.approx(0.5)  # midpoint is x = 1
    assert side_of(np.array([0.2, 9.0]), pos, neg, v) == pytest.approx(-0.8)
    res = heldout_accuracy(v, pos, neg, np.array([[3.0, 0.0], [0.5, 0.0]]), np.array([[-1.0, 0.0], [1.5, 0.0]]))
    assert res == {"accuracy": 0.5, "n": 4}


def test_leave_one_group_out_on_separable_groups_is_perfect():
    rng = np.random.default_rng(3)
    groups, rows, labels = [], [], {}
    for g, sign in [("p1", 1), ("p2", 1), ("p3", 1), ("n1", -1), ("n2", -1), ("n3", -1)]:
        labels[g] = sign
        for _ in range(4):
            rows.append([sign * 3.0, *rng.normal(size=3)])
            groups.append(g)
    res = leave_one_group_out(np.array(rows), groups, labels)
    assert res["accuracy"] == 1.0 and res["n"] == 6


# --- records -------------------------------------------------------------------------------


def test_records_have_stable_ids_and_cover_every_approved_project():
    recs = load_records(CONTENT)
    parents = {r.parent for r in recs}
    assert parents == {p.stem for p in (CONTENT / "projects").glob("*.md")}
    for r in recs:
        assert re.fullmatch(r"[a-z0-9-]+(/[a-z0-9-]+)?", r.id)
        assert r.kind in {"project", "section"} and r.route == f"/work/{r.parent}"
        assert r.text.strip()
    assert load_records(CONTENT) == recs  # deterministic


def test_markdown_cleaning_and_slug():
    assert clean_markdown("| a | **b** |\n| --- | --- |\n- [x](https://e.com) `y`") == "a b x y"
    assert slug("What I built") == "what-i-built"


# --- full pipeline with the fake encoder ---------------------------------------------------


def test_pipeline_is_byte_identical_across_rebuilds_and_passes_schemas():
    recs = load_records(CONTENT)
    a = build(recs, CONTENT, fake_encode, FAKE_MODEL)
    b = build(recs, CONTENT, fake_encode, FAKE_MODEL)
    assert a == b
    data = {n: json.loads(a[f"{n}.json"]) for n in NAMES}
    assert validate_set(data) == []
    manifest = data["manifest"]
    for name, digest in manifest["files"].items():
        assert hashlib.sha256(a[name].encode("utf-8")).hexdigest() == digest


def test_schema_checks_catch_broken_artifacts():
    a = build(load_records(CONTENT), CONTENT, fake_encode, FAKE_MODEL)
    data = {n: json.loads(a[f"{n}.json"]) for n in NAMES}
    data["embeddings"]["vectors"][0] = [0.0] * FAKE_DIM
    data["projection"]["coords3"][0] = [1.0, 2.0]
    data["records"]["records"][0]["route"] = "javascript:alert(1)"
    errors = validate_set(data)
    assert any(e.startswith("records:") and "javascript" in e for e in errors)
    data["records"]["records"][0]["route"] = "/work/x"
    errors = validate_set(data)
    assert any("embeddings[0]" in e for e in errors)
    assert any("coords3" in e for e in errors)
    data = {n: json.loads(a[f"{n}.json"]) for n in NAMES}
    data["queries"]["queries"][0]["vector"][0] = float("nan")
    data["projection"]["mean"][0] = float("inf")
    errors = validate_set(data)
    assert any("queries." in e for e in errors)
    assert any("projection" in e and "finite" in e for e in errors)


def test_build_output_hashes_are_checked():
    a = build(load_records(CONTENT), CONTENT, fake_encode, FAKE_MODEL)
    data = {n: json.loads(a[f"{n}.json"]) for n in NAMES}
    assert validate_set(data, a) == []
    tampered = dict(a)
    tampered["records.json"] = a["records.json"].replace("Karigar", "Karigar!", 1)
    assert any("hash" in e for e in validate_set(data, tampered))


def test_dumps_rounds_and_has_no_negative_zero():
    assert dumps({"b": -0.0000001, "a": 1.23456789}) == '{"a":1.234568,"b":0.0}\n'


# --- committed artifacts (built with the real model) ---------------------------------------


def _committed():
    return {n: json.loads((DATA / f"{n}.json").read_text(encoding="utf-8")) for n in NAMES}


def test_committed_artifacts_are_valid_and_match_their_manifest():
    data = _committed()
    assert validate_set(data) == []
    m = data["manifest"]
    assert m["model"] == {"id": MODEL_ID, "revision": MODEL_REVISION, "dim": MODEL_DIM}
    for name, digest in m["files"].items():
        assert hashlib.sha256((DATA / name).read_bytes()).hexdigest() == digest, name


def test_committed_artifacts_match_current_content():
    """If content/ changed, public/data must be rebuilt (corpus hash and record texts)."""
    m = _committed()["manifest"]
    recs = load_records(CONTENT)
    assert m["corpus_hash"] == corpus_hash(recs), "content changed: run ml/build_index.py"
    assert [r["id"] for r in _committed()["records"]["records"]] == [r.id for r in recs]


def test_projection_coordinates_follow_the_stored_mean_components_and_scale():
    d = _committed()
    e = np.array(d["embeddings"]["vectors"])
    p = d["projection"]
    coords3 = (e - np.array(p["mean"])) @ np.array(p["components"]).T * p["scale"]
    assert np.allclose(coords3, np.array(p["coords3"]), atol=1e-4)
    assert np.array(p["coords2"]) == pytest.approx(np.array(p["coords3"])[:, :2])


def test_evaluation_numbers_recompute_from_the_committed_embeddings():
    """Hand-edited but plausible numbers would fail: recompute from embeddings.json."""
    d = _committed()
    e = np.array(d["embeddings"]["vectors"])
    ev = d["evaluation"]
    _, _, ratio = fit_pca(e, 3)
    assert ratio.sum() == pytest.approx(ev["projection"]["explained_variance_3d"], abs=1e-3)
    assert ratio[:2].sum() == pytest.approx(ev["projection"]["explained_variance_2d"], abs=1e-3)
    p = d["projection"]
    k = ev["projection"]["neighbour_overlap_k"]
    assert neighbour_overlap(e, np.array(p["coords3"]), k) == pytest.approx(ev["projection"]["neighbour_overlap_3d"], abs=0.02)
    recs = d["records"]["records"]
    labels = {r["parent"]: (1 if r["side"] == "break" else -1) for r in recs}
    lopo = leave_one_group_out(e, [r["parent"] for r in recs], labels)
    assert lopo["accuracy"] == pytest.approx(ev["steering"]["security"]["accuracy"], abs=1e-6)  # stored rounded to 6 dp
    for q in d["queries"]["queries"]:
        ranked = rank_parents(np.array(q["vector"]), e, [r["parent"] for r in recs])
        assert [t["parent"] for t in q["top"]] == [pr for pr, _ in ranked[: len(q["top"])]]


def test_evaluation_holds_real_measured_values():
    ev = _committed()["evaluation"]
    p = ev["projection"]
    assert 0 < p["explained_variance_3d"] <= 1 and 0 < p["neighbour_overlap_3d"] <= 1
    steer_axes = {a["id"]: a for a in _committed()["steering"]["axes"]}
    for key in ("research", "security"):
        assert steer_axes[key]["validation"]["accuracy"] == ev["steering"][key]["accuracy"]
        assert steer_axes[key]["enabled"] == (ev["steering"][key]["accuracy"] >= ev["steering"]["enable_threshold"])
        # Validated on few checks -> must be labelled experimental, never presented as settled.
        assert steer_axes[key]["experimental"] == (steer_axes[key]["validation"]["n"] < 10)


PRIVATE = [
    re.compile(r"(?<!\w)(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\w)"),  # standalone Indian mobile number
    re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"),  # any email address
    re.compile(r"C:\\\\Users|/home/|AppData", re.I),  # local paths
]


def test_private_data_patterns_catch_real_numbers_but_not_hashes():
    phone = PRIVATE[0]
    assert phone.search("call +91 98765 43210 today")
    assert phone.search('"9876543210"')
    assert not phone.search("e3b0c44298fc1c149afb9876543210b6")


def test_no_private_data_in_public_artifacts():
    for path in DATA.glob("*.json"):
        text = path.read_text(encoding="utf-8")
        for pat in PRIVATE:
            assert not pat.search(text), f"{path.name}: matches {pat.pattern}"
