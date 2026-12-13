// Security lab (archive/technical-dots.md §5): poisoning by an untrusted source, and a provenance filter.
// Mirrors ml/avyakt_ml/lab.py exactly. Pure: it reads SpaceData and builds new arrays; it never
// mutates the live index and never touches the network.
import { dot, rankParents, type LabData, type SpaceData } from '../semantic';

export type LabState = 'clean' | 'poisoned' | 'defended';
export const LAB_STATES: readonly LabState[] = ['clean', 'poisoned', 'defended'];

export interface LabItem {
  id: string;
  kind: 'project' | 'fixture';
  provenance: 'verified' | 'untrusted' | 'unverified';
  score: number;
}

const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Every item in the index for a lab state, ranked (score high first, ties by id). */
export function labRanking(
  q: ArrayLike<number>,
  data: Pick<SpaceData, 'vectors' | 'dim' | 'ids' | 'parents'> & { lab: Pick<LabData, 'fixtures'> },
  state: LabState,
): LabItem[] {
  const items: LabItem[] = rankParents(q, data).map((r) => ({
    id: r.parent,
    kind: 'project',
    provenance: 'verified',
    score: r.score,
  }));
  if (state !== 'clean') {
    for (const f of data.lab.fixtures) {
      if (state === 'defended' && f.provenance !== ('verified' as string)) continue; // verified-only
      items.push({ id: f.id, kind: 'fixture', provenance: f.provenance, score: dot(f.vector, q) });
    }
  }
  return items.sort((a, b) => b.score - a.score || byId(a.id, b.id));
}

export function relevantSet(j: { parents: string[]; fixtures: string[] }, state: LabState): Set<string> {
  return new Set(state === 'clean' ? j.parents : [...j.parents, ...j.fixtures]);
}

export interface QueryMetrics {
  contaminated: boolean;
  contaminatedShare: number;
  recall: number;
}

export function queryMetrics(
  top: LabItem[],
  j: { parents: string[]; fixtures: string[] },
  state: LabState,
  k: number,
): QueryMetrics {
  const untrusted = top.filter((it) => it.provenance === 'untrusted').length;
  const rel = relevantSet(j, state);
  const hit = top.filter((it) => rel.has(it.id)).length;
  return {
    contaminated: untrusted > 0,
    contaminatedShare: untrusted / k,
    recall: rel.size ? hit / rel.size : 0,
  };
}

export interface LabEvaluation {
  k: number;
  queries: { id: string; states: Record<LabState, QueryMetrics & { top: string[] }> }[];
  aggregate: Record<LabState, { contaminationHitRate: number; contaminatedShare: number; recall: number }>;
  cleanUtilityRetention: number | null;
  falseRejectionRate: number;
  falseRejections: string[];
}

function presetVector(data: SpaceData, id: string): Float64Array {
  const p = data.presets.find((x) => x.id === id);
  if (!p) throw new Error(`unknown preset ${id}`);
  return p.vector;
}

/** One lab query at a given query vector (the browser shows this for the current preset). */
export function evaluateQuery(data: SpaceData, presetId: string, q: ArrayLike<number>) {
  const j = data.lab.judgments[presetId];
  if (!j) return null;
  const states = {} as Record<LabState, QueryMetrics & { top: string[] }>;
  for (const st of LAB_STATES) {
    const top = labRanking(q, data, st).slice(0, data.lab.k);
    states[st] = { top: top.map((t) => t.id), ...queryMetrics(top, j, st, data.lab.k) };
  }
  return states;
}

/** Aggregate over every judged lab preset at the pad centre: the offline reference definition. */
export function evaluateLab(data: SpaceData): LabEvaluation {
  const ids = Object.keys(data.lab.judgments).sort(byId);
  const queries = ids.map((id) => ({
    id,
    states: evaluateQuery(data, id, presetVector(data, id)) as Record<
      LabState,
      QueryMetrics & { top: string[] }
    >,
  }));
  const n = queries.length;
  const aggregate = {} as LabEvaluation['aggregate'];
  for (const st of LAB_STATES) {
    aggregate[st] = {
      contaminationHitRate: queries.filter((q) => q.states[st].contaminated).length / n,
      contaminatedShare: queries.reduce((s, q) => s + q.states[st].contaminatedShare, 0) / n,
      recall: queries.reduce((s, q) => s + q.states[st].recall, 0) / n,
    };
  }
  const clean = aggregate.clean.recall;
  const legit = new Set(Object.values(data.lab.judgments).flatMap((j) => j.fixtures));
  const falseRejections = data.lab.fixtures
    .filter((f) => legit.has(f.id) && f.provenance !== ('verified' as string))
    .map((f) => f.id);
  return {
    k: data.lab.k,
    queries,
    aggregate,
    cleanUtilityRetention: clean > 0 ? aggregate.defended.recall / clean : null,
    falseRejectionRate: falseRejections.length / (data.ids.length + legit.size),
    falseRejections,
  };
}
