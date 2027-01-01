"""The edit list keeps its promises: length, bar lines, real frames only, nothing shown that must not be."""

import json
import re
from pathlib import Path

import pytest

TRAILER = Path(__file__).resolve().parents[1]
EDIT = json.loads((TRAILER / "edit.json").read_text(encoding="utf8"))
FILM = json.loads((TRAILER.parent / "src/data/film.json").read_text(encoding="utf8"))
CUTS = EDIT["cuts"]
CAPTURED = {
    name: int(n) / EDIT["fps"]
    for name, n in re.findall(
        r"record\(\s*page,\s*'(\w+)',\s*(\d+)", (TRAILER / "scripts/capture.mjs").read_text(encoding="utf8")
    )
}


def starts(items):
    at, out = 0.0, []
    for i in items:
        out.append(round(at, 3))
        at += i["seconds"]
    return out, at


@pytest.mark.parametrize(("name", "seconds"), [("trailer", 45), ("teaser", 15)])
def test_length(name, seconds):
    assert starts(CUTS[name]["shots"])[1] == pytest.approx(seconds, abs=0.5)
    assert starts(CUTS[name]["music"])[1] >= starts(CUTS[name]["shots"])[1]


@pytest.mark.parametrize("name", CUTS)
def test_every_music_change_is_a_picture_cut_on_a_bar_line(name):
    shots = starts(CUTS[name]["shots"])[0]
    music = CUTS[name]["music"]
    for at, cue in zip(starts(music)[0], music):
        assert at in shots
        bar = EDIT["cues"][cue["cue"]]["bar"]
        if at:
            assert cue["from"] % bar == 0
        if cue is not music[-1]:
            assert ((cue["from"] + cue["seconds"]) / bar) % 1 == pytest.approx(0, abs=1e-6)


@pytest.mark.parametrize("name", CUTS)
def test_shots_use_frames_that_exist(name):
    lengths = {f"act{a['n']}": a["duration"] for a in FILM["acts"]} | CAPTURED
    for shot in CUTS[name]["shots"]:
        end = shot["from"] + shot["seconds"]
        if "sink" in shot:  # already black by the time the frames run out
            end = shot["from"] + shot["sink"][1]
        assert end <= lengths[shot["src"]] + 1e-6, shot


@pytest.mark.parametrize("name", CUTS)
def test_horizon_is_never_shown(name):
    """Its film screen carries a mock evaluation panel."""
    for shot in CUTS[name]["shots"]:
        if shot["src"] == "act3":
            assert shot["from"] + shot["seconds"] <= 18 or shot["from"] >= 26, shot


@pytest.mark.parametrize("name", CUTS)
def test_type_is_set_inside_the_running_time_and_closes_on_the_address(name):
    end = starts(CUTS[name]["shots"])[1]
    script = (TRAILER / "scripts/type.mjs").read_text(encoding="utf8")
    for t in CUTS[name]["type"]:
        assert re.search(rf"^  '?{t['card']}'?:", script, re.M)
        assert 0 <= t["at"] < t["until"] <= end
        assert t["until"] - t["at"] >= 0.9
    assert CUTS[name]["type"][-1]["card"] == "end-credit"
    assert "haragam.dev" in script
