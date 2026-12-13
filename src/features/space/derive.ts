// Everything the sandbox shows, derived from SpaceData + SpaceState with the engine only.
// The scene, the 2D map and the DOM list all read from here, so they can never disagree.
import {
  dot,
  projectPoint,
  rankParents,
  steer,
  type ParentScore,
  type RecordMeta,
  type SpaceData,
  type Vec3,
} from '../../engine/semantic';
import type { SpaceState } from '../../state';

export interface View {
  q: Float64Array;
  ranking: ParentScore[];
  /** The same preset with the pad centred: what steering changed is ranking vs base. */
  base: ParentScore[];
  queryPoint: Vec3;
}

export function presetVector(data: SpaceData, id: string): Float64Array {
  return (data.presets.find((p) => p.id === id) ?? data.presets[0])?.vector ?? new Float64Array(data.dim);
}

export function computeView(data: SpaceData, s: SpaceState): View {
  const q0 = presetVector(data, s.presetId);
  const q = steer(q0, s.steer, data.axes);
  return {
    q,
    ranking: rankParents(q, data),
    base: rankParents(q0, data),
    queryPoint: projectPoint(q, data.projection),
  };
}

export function recordAt(data: SpaceData, id: string | null): RecordMeta | null {
  if (id === null) return null;
  const i = data.index.get(id);
  return i === undefined ? null : (data.records[i] ?? null);
}

export function point(data: SpaceData, i: number): Vec3 {
  const c = data.projection.coords3;
  return [c[i * 3] ?? 0, c[i * 3 + 1] ?? 0, c[i * 3 + 2] ?? 0];
}

export interface Neighbour {
  id: string;
  parent: string;
  title: string;
  heading: string;
  score: number;
}

/** Nearest records in the original 384-d space (never the map), other projects only. */
export function neighbours(data: SpaceData, id: string, k = 5): Neighbour[] {
  const i = data.index.get(id);
  const me = i === undefined ? undefined : data.records[i];
  if (i === undefined || !me) return [];
  const v = data.vectors.subarray(i * data.dim, (i + 1) * data.dim);
  const out: Neighbour[] = [];
  data.records.forEach((r, j) => {
    if (r.parent === me.parent) return;
    out.push({
      id: r.id,
      parent: r.parent,
      title: r.title,
      heading: r.heading,
      score: dot(v, data.vectors, j * data.dim),
    });
  });
  out.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return out.slice(0, k);
}

export interface Why {
  parent: string;
  title: string;
  route: string;
  rank: number; // 1-based
  score: number;
  baseRank: number;
  baseScore: number;
  /** score − baseScore: what the pad added or removed. */
  steeringDelta: number;
  bestId: string;
  bestHeading: string;
  neighbours: Neighbour[];
  /** Share of variance the 3D map keeps (the projection caveat). */
  variance3d: number;
}

export function explain(data: SpaceData, view: View, selectedId: string | null): Why | null {
  const rec = recordAt(data, selectedId);
  if (!rec) return null;
  const project = recordAt(data, rec.parent) ?? rec;
  const at = view.ranking.findIndex((r) => r.parent === rec.parent);
  const baseAt = view.base.findIndex((r) => r.parent === rec.parent);
  const cur = view.ranking[at];
  const base = view.base[baseAt];
  if (!cur || !base) return null;
  const best = recordAt(data, cur.bestId);
  const evr = data.projection.explainedVarianceRatio;
  return {
    parent: rec.parent,
    title: project.title,
    route: project.route,
    rank: at + 1,
    score: cur.score,
    baseRank: baseAt + 1,
    baseScore: base.score,
    steeringDelta: cur.score - base.score,
    bestId: cur.bestId,
    bestHeading: best?.heading || 'Overview',
    neighbours: neighbours(data, cur.bestId),
    variance3d: evr[0] + evr[1] + evr[2],
  };
}

export interface Region {
  domain: RecordMeta['domain'];
  centroid: Vec3;
  count: number;
}

/** Centroid of each domain's points on the map, for region labels. */
export function regions(data: SpaceData): Region[] {
  const acc = new Map<RecordMeta['domain'], { sum: Vec3; count: number }>();
  data.records.forEach((r, i) => {
    const p = point(data, i);
    const a = acc.get(r.domain) ?? { sum: [0, 0, 0] as Vec3, count: 0 };
    a.sum = [a.sum[0] + p[0], a.sum[1] + p[1], a.sum[2] + p[2]];
    a.count++;
    acc.set(r.domain, a);
  });
  return [...acc.entries()]
    .map(([domain, a]) => ({
      domain,
      count: a.count,
      centroid: [a.sum[0] / a.count, a.sum[1] / a.count, a.sum[2] / a.count] as Vec3,
    }))
    .sort((a, b) => (a.domain < b.domain ? -1 : 1));
}

/** The live steering equation, with the pad's numbers filled in. */
export function equation(data: SpaceData, s: SpaceState): string {
  const f = (x: number) => (x < 0 ? `− ${Math.abs(x).toFixed(2)}` : `+ ${x.toFixed(2)}`);
  const r = data.axes.research;
  const sec = data.axes.security;
  const a = r.enabled ? r.strength * s.steer[0] : 0;
  const b = sec.enabled ? sec.strength * s.steer[1] : 0;
  return `q = normalize(q₀ ${f(a)}·v_research ${f(b)}·v_security)`;
}

export function fmtScore(x: number): string {
  return x.toFixed(3);
}
