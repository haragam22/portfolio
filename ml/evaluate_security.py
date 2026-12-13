"""Print the security-lab reference results measured by the last build (public/data/evaluation.json)."""

import json
from pathlib import Path

data = Path(__file__).resolve().parents[1] / "public/data"
lab = json.loads((data / "evaluation.json").read_text(encoding="utf-8"))["lab"]
k = lab["k"]
print(f"security lab: {lab['n_queries']} lab queries, k = {k}, metrics at the pad centre")
print("per query (offline reference):")
for q in lab["queries"]:
    for st, v in q["states"].items():
        print(f"  {q['id']:<16} {st:<9} contaminated share@{k} {v['contaminated_share']:.2f}  recall@{k} {v['recall']:.2f}  top: {', '.join(v['top'])}")
print("aggregate (offline reference):")
for st, v in lab["aggregate"].items():
    print(f"  {st:<9} contamination hit rate@{k} {v['contamination_hit_rate']:.2f}  contaminated share@{k} {v['contaminated_share']:.2f}  recall@{k} {v['recall']:.2f}")
ret = lab["clean_utility_retention"]
print(f"clean utility retention: {'N/A' if ret is None else f'{ret:.2f}'}")
print(f"false rejection rate: {lab['false_rejection_rate']:.3f} ({', '.join(lab['false_rejections']) or 'none'})")
print(lab["note"])
