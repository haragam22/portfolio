"""Phase 7: story.json legs are complete, honest and placed on real coordinates."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np

from avyakt_ml.records import parse_project

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"


def _load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def test_thirteen_legs_in_the_storyboard_order():
    ids = [leg["id"] for leg in _load("story")["legs"]]
    assert ids == [
        "launch", "map", "karigar", "gallasaathi", "sonicscript", "crescendo-defence",
        "horizon", "anchor", "recall", "poison", "defend", "close", "your-turn",
    ]


def test_timing_matches_idea_md():
    story = _load("story")
    legs = {leg["id"]: leg for leg in story["legs"]}
    starts, t = {}, 0.0
    for leg in story["legs"]:
        starts[leg["id"]] = t
        t += leg["weight"]
    assert story["total_seconds"] == 92
    assert starts["karigar"] <= 16 and starts["poison"] == 60 and starts["defend"] == 68
    assert starts["close"] == 78 and starts["your-turn"] == 92
    assert sum(1 for leg in legs.values() if leg["kind"] == "flagship") == 6


def test_flagship_captions_are_copied_from_the_approved_case_studies():
    for leg in _load("story")["legs"]:
        if leg["kind"] != "flagship":
            continue
        meta, _ = parse_project(ROOT / "content" / "projects" / f"{leg['id']}.md")
        assert meta["flagship"] and not meta["draft"]
        assert leg["title"] == meta["title"]
        assert leg["caption"] == meta["oneLiner"]
        assert leg["signal"] == meta.get("signal")
        assert leg["award"] == meta.get("award")


def test_no_unpublished_crescendo_number():
    text = json.dumps(_load("story")).lower()
    assert "4 in 10" not in text and "4/10" not in text


def test_waypoints_are_real_coordinates():
    proj = _load("projection")
    ids = proj["ids"]
    coords = np.array(proj["coords3"])
    mu, w, scale = np.array(proj["mean"]), np.array(proj["components"]), proj["scale"]
    queries = {q["id"]: np.array(q["vector"]) for q in _load("queries")["queries"]}
    for leg in _load("story")["legs"]:
        target = np.array(leg["target"])
        if leg["kind"] == "flagship":
            assert np.allclose(target, coords[ids.index(leg["id"])], atol=1e-6)
        elif leg["state"]["preset"]:
            expected = ((queries[leg["state"]["preset"]] - mu) @ w.T) * scale
            assert np.allclose(target, expected, atol=1e-4)
        else:
            assert np.allclose(target, 0)
