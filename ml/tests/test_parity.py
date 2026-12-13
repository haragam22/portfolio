"""Phase 4: the parity fixture the browser tests use must match the committed public/data."""

from __future__ import annotations

import json
from pathlib import Path

from avyakt_ml.parity import PADS, build_parity

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "tests" / "fixtures" / "parity.json"


def test_fixture_is_fresh():
    assert FIXTURE.read_text(encoding="utf-8") == build_parity(ROOT / "public" / "data"), (
        "tests/fixtures/parity.json is stale: run python ml/parity_fixture.py"
    )


def test_fixture_covers_every_preset_and_pad():
    fx = json.loads(FIXTURE.read_text(encoding="utf-8"))
    presets = [q["id"] for q in json.loads((ROOT / "public/data/queries.json").read_text(encoding="utf-8"))["queries"]]
    got = {(c["preset"], tuple(c["steer"])) for c in fx["cases"]}
    assert got == {(p, pad) for p in presets for pad in PADS}


def test_centre_pad_matches_stored_query_ranking():
    """At (0, 0) steering is a no-op, so the fixture ranking equals queries.json's stored top."""
    fx = json.loads(FIXTURE.read_text(encoding="utf-8"))
    stored = {q["id"]: q["top"] for q in json.loads((ROOT / "public/data/queries.json").read_text(encoding="utf-8"))["queries"]}
    for c in fx["cases"]:
        if c["steer"] == [0.0, 0.0]:
            # queries.json keeps the top TOP_K; the fixture ranks every project.
            top = c["top"][: len(stored[c["preset"]])]
            assert [t["parent"] for t in top] == [t["parent"] for t in stored[c["preset"]]]
            for a, b in zip(top, stored[c["preset"]]):
                assert abs(a["score"] - b["score"]) < 1e-4
