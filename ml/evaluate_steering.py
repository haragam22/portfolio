"""Print the steering-axis validation measured by the last build (public/data/evaluation.json)."""

import json
from pathlib import Path

data = Path(__file__).resolve().parents[1] / "public/data"
ev = json.loads((data / "evaluation.json").read_text(encoding="utf-8"))["steering"]
axes = {a["id"]: a for a in json.loads((data / "steering.json").read_text(encoding="utf-8"))["axes"]}
print(f"enable threshold: {ev['enable_threshold']}")
for key in ("research", "security"):
    a = axes[key]
    v = a["validation"]
    state = "enabled" if a["enabled"] else "DISABLED"
    print(f"{key}: {v['method']}, accuracy {v['accuracy']:.2f} on n={v['n']} -> {state}")
for d in ev["security"]["detail"]:
    print(f"  security LOPO {d['group']}: expected {d['expected']:+d}, score {d['score']:+.4f}, {'ok' if d['correct'] else 'WRONG'}")
