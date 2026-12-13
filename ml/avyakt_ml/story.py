"""story.json (archive/technical-dots.md §8): the autopilot's legs with real waypoints.

Each leg's camera target comes from the projection: a project's own point, the query's point
(the preset projected with the same PCA), or the map's centre. Flagship captions are copied from
the approved case-study front matter, so the story can never say more than the case studies.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import yaml

from .records import parse_project

SIDE = {"build": "Build", "break": "Break"}


def build_story(content_dir: Path, ids: list[str], coords3: np.ndarray, query_points: dict[str, np.ndarray]) -> dict:
    cfg = yaml.safe_load((content_dir / "story.yaml").read_text(encoding="utf-8"))
    index = {rid: i for i, rid in enumerate(ids)}
    legs = []
    for leg in cfg["legs"]:
        focus = leg["focus"]
        if focus == "all":
            target = np.zeros(3)
        elif focus == "query":
            target = query_points[leg["preset"]]
        else:
            target = coords3[index[focus]]
        out = {
            "id": leg["id"],
            "weight": float(leg["weight"]),
            "target": target,
            "dist": float(leg["dist"]),
            "state": {
                "preset": leg.get("preset"),
                "lab": leg.get("lab", "clean"),
                "sel": leg.get("sel"),
            },
            "kind": "flagship" if leg.get("sel") else "scene",
        }
        if leg.get("sel"):
            meta, _ = parse_project(content_dir / "projects" / f"{leg['sel']}.md")
            if not meta.get("flagship") or meta.get("draft"):
                raise ValueError(f"story leg {leg['id']}: {leg['sel']} is not an approved flagship")
            out["title"] = meta["title"]
            out["caption"] = meta["oneLiner"]
            out["side"] = SIDE[meta["side"]]
            out["signal"] = meta.get("signal")
            out["award"] = meta.get("award")
        else:
            out["title"] = leg["title"]
            out["caption"] = leg.get("caption")
            out["side"] = None
            out["signal"] = None
            out["award"] = None
        legs.append(out)
    if [l["id"] for l in legs][-1] != "your-turn":
        raise ValueError("the story must end on your-turn")
    return {"total_seconds": float(sum(l["weight"] for l in legs[:-1])), "legs": legs}
