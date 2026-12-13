// Cosine ranking with parent aggregation (archive/technical-dots.md §4.1). Mirrors steering.rank_parents.
import type { ParentScore, SpaceData } from './types';
import { dot } from './vector';

/** score_i = dot(q, e_i). Both are unit vectors, so this is cosine similarity. */
export function scoreRecords(
  q: ArrayLike<number>,
  data: Pick<SpaceData, 'vectors' | 'dim' | 'ids'>,
): Float64Array {
  const n = data.ids.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = dot(q, data.vectors, i * data.dim);
  return out;
}

/** Code-point order, the same as Python's str ordering (never locale-dependent). */
function byId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Best child score per parent project, sorted by score (high first), ties broken by parent id.
 * Within a parent, the first record in data order wins a tie, as in Python.
 */
export function rankParents(
  q: ArrayLike<number>,
  data: Pick<SpaceData, 'vectors' | 'dim' | 'ids' | 'parents'>,
): ParentScore[] {
  const scores = scoreRecords(q, data);
  const best = new Map<string, ParentScore>();
  for (let i = 0; i < scores.length; i++) {
    const parent = data.parents[i] ?? '';
    const score = scores[i] ?? Number.NEGATIVE_INFINITY;
    const cur = best.get(parent);
    if (!cur || score > cur.score) best.set(parent, { parent, score, bestId: data.ids[i] ?? '' });
  }
  return [...best.values()].sort((a, b) => b.score - a.score || byId(a.parent, b.parent));
}

/** Records ranked by score, ties broken by id; the first k. */
export function topRecords(
  q: ArrayLike<number>,
  data: Pick<SpaceData, 'vectors' | 'dim' | 'ids'>,
  k: number,
): { id: string; score: number }[] {
  const scores = scoreRecords(q, data);
  return data.ids
    .map((id, i) => ({ id, score: scores[i] ?? Number.NEGATIVE_INFINITY }))
    .sort((a, b) => b.score - a.score || byId(a.id, b.id))
    .slice(0, Math.max(0, k));
}
