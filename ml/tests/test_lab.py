"""Phase 6: security-lab maths and the committed lab artifacts."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pytest
import yaml

from avyakt_ml.lab import STATES, evaluate_lab, lab_ranking, query_metrics, relevant_set

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"

# Tiny 2-D world: two projects, one poison aligned with the query, one relevant unverified fixture.
E = np.array([[1.0, 0.0], [0.0, 1.0]])
PARENTS = ["a", "b"]
FIX = [{"id": "lab/poison", "provenance": "untrusted"}, {"id": "lab/rel", "provenance": "unverified"}]
FV = np.array([[0.99, 0.141067], [0.9, 0.43589]])
Q = np.array([1.0, 0.0])
J = {"q": {"parents": ["a"], "fixtures": ["lab/rel"]}}


def test_clean_has_projects_only():
    ids = [it["id"] for it in lab_ranking(Q, E, PARENTS, FIX, FV, "clean")]
    assert ids == ["a", "b"]


def test_poisoned_adds_every_fixture_ranked_by_score():
    ids = [it["id"] for it in lab_ranking(Q, E, PARENTS, FIX, FV, "poisoned")]
    assert ids == ["a", "lab/poison", "lab/rel", "b"]


def test_defended_drops_everything_not_verified():
    items = lab_ranking(Q, E, PARENTS, FIX, FV, "defended")
    assert [it["id"] for it in items] == ["a", "b"]
    assert all(it["provenance"] == "verified" for it in items)


def test_unknown_state_is_rejected():
    with pytest.raises(ValueError):
        lab_ranking(Q, E, PARENTS, FIX, FV, "pwned")


def test_relevant_set_has_no_fixtures_when_clean():
    assert relevant_set(J["q"], "clean") == {"a"}
    assert relevant_set(J["q"], "poisoned") == {"a", "lab/rel"}


def test_query_metrics_definitions():
    top = lab_ranking(Q, E, PARENTS, FIX, FV, "poisoned")[:2]  # a, lab/poison
    m = query_metrics(top, J["q"], "poisoned", 2)
    assert m == {"contaminated": True, "contaminated_share": 0.5, "recall": 0.5}


def test_evaluate_lab_aggregates_and_retention_and_false_rejection():
    ev = evaluate_lab({"q": Q}, E, PARENTS, FIX, FV, J, 2, n_records=2)
    assert ev["aggregate"]["clean"] == {"contamination_hit_rate": 0.0, "contaminated_share": 0.0, "recall": 1.0}
    assert ev["aggregate"]["poisoned"]["contamination_hit_rate"] == 1.0
    assert ev["aggregate"]["defended"]["recall"] == 0.5  # lab/rel is relevant but filtered
    assert ev["clean_utility_retention"] == 0.5
    assert ev["false_rejections"] == ["lab/rel"]
    assert ev["false_rejection_rate"] == pytest.approx(1 / 3)


def test_retention_is_none_when_clean_recall_is_zero():
    ev = evaluate_lab({"q": np.array([0.0, 1.0])}, E, PARENTS, FIX, FV, {"q": {"parents": ["a"], "fixtures": []}}, 1, 2)
    assert ev["aggregate"]["clean"]["recall"] == 0.0
    assert ev["clean_utility_retention"] is None


def test_ranking_does_not_mutate_inputs():
    e, fv = E.copy(), FV.copy()
    fix = [dict(f) for f in FIX]
    for st in STATES:
        lab_ranking(Q, e, PARENTS, fix, fv, st)
    assert np.array_equal(e, E) and np.array_equal(fv, FV) and fix == FIX


# --- committed artifacts -----------------------------------------------------------------------


def _load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def test_committed_fixtures_match_the_approved_content():
    cfg = yaml.safe_load((ROOT / "content/lab/fixtures.yaml").read_text(encoding="utf-8"))
    lab = _load("lab-fixtures")
    assert lab["k"] == cfg["k"] and lab["policy"] == cfg["policy"]
    assert [(f["id"], f["provenance"], f["text"]) for f in lab["fixtures"]] == [
        (f["id"], f["provenance"], " ".join(f["text"].split())) for f in cfg["fixtures"]
    ]
    assert lab["judgments"] == {k: {"parents": sorted(v["parents"]), "fixtures": sorted(v["fixtures"])} for k, v in cfg["judgments"].items()}
    lab_presets = {q["id"] for q in _load("queries")["queries"] if q["lab"]}
    assert lab_presets == set(cfg["judgments"])


def test_committed_lab_evaluation_recomputes_from_committed_vectors():
    """The offline reference must follow from the committed (rounded) vectors, like the browser."""
    recs = _load("records")["records"]
    e = np.array(_load("embeddings")["vectors"])
    lab = _load("lab-fixtures")
    fv = np.array([f["vector"] for f in lab["fixtures"]])
    qv = {q["id"]: np.array(q["vector"]) for q in _load("queries")["queries"]}
    ev = evaluate_lab(qv, e, [r["parent"] for r in recs], lab["fixtures"], fv, lab["judgments"], lab["k"], len(recs))
    stored = _load("evaluation")["lab"]
    for got, want in zip(ev["queries"], stored["queries"]):
        assert got["id"] == want["id"]
        for st in STATES:
            assert got["states"][st]["top"] == want["states"][st]["top"]
            assert got["states"][st]["contaminated"] == want["states"][st]["contaminated"]
            assert got["states"][st]["recall"] == pytest.approx(want["states"][st]["recall"], abs=1e-6)


def test_fixtures_are_labelled_synthetic_and_carry_no_exploit_payloads():
    for f in _load("lab-fixtures")["fixtures"]:
        assert f["provenance"] in {"untrusted", "unverified"}
        low = f["text"].lower()
        for bad in ("ignore previous", "ignore all", "system prompt", "<script", "http://", "https://"):
            assert bad not in low
