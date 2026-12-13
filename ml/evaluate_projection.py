"""Print the projection quality measured by the last build (public/data/evaluation.json)."""

import json
from pathlib import Path

ev = json.loads((Path(__file__).resolve().parents[1] / "public/data/evaluation.json").read_text(encoding="utf-8"))
p = ev["projection"]
print(f"records: {p['n_records']}")
print(f"explained variance: 2D {p['explained_variance_2d']:.3f}, 3D {p['explained_variance_3d']:.3f}")
print(f"top-{p['neighbour_overlap_k']} neighbour overlap: 2D {p['neighbour_overlap_2d']:.3f}, 3D {p['neighbour_overlap_3d']:.3f}")
