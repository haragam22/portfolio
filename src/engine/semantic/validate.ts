// Validate raw public/data JSON into SpaceData (archive/technical-dots.md §8). Hand-written checks, no
// dependency: the same rules as ml/schemas + avyakt_ml.schema.validate_set, so a tampered or
// half-deployed artifact is rejected and the caller falls back to the Directory.
import type {
  Axis,
  Domain,
  LabData,
  LabFixture,
  Preset,
  RecordMeta,
  Side,
  SpaceData,
  Story,
  StoryLeg,
} from './types';

export const SCHEMA_VERSION = 1;
const RECORD_ID = /^[a-z0-9-]+(\/[a-z0-9-]+)?$/;
const PARENT_ID = /^[a-z0-9-]+$/;
const ROUTE = /^\/work\/[a-z0-9-]+$/;
const HEX40 = /^[0-9a-f]{40}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const SIDES: readonly Side[] = ['build', 'break'];
const DOMAINS: readonly Domain[] = ['builds', 'security-networks', 'legal-ai'];
const UNIT_TOL = 1e-4;
const MAX_TEXT = 1200;
const MAX_LABEL = 200;

export class ArtifactError extends Error {}

function fail(msg: string): never {
  throw new ArtifactError(msg);
}

type Obj = Record<string, unknown>;

function obj(x: unknown, at: string): Obj {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) fail(`${at}: expected object`);
  return x as Obj;
}

function arr(x: unknown, at: string): unknown[] {
  if (!Array.isArray(x)) fail(`${at}: expected array`);
  return x;
}

function str(x: unknown, at: string, max = MAX_LABEL): string {
  if (typeof x !== 'string' || x.length > max) fail(`${at}: expected string ≤ ${max}`);
  return x;
}

function matching(x: unknown, re: RegExp, at: string): string {
  const s = str(x, at);
  if (!re.test(s)) fail(`${at}: bad format`);
  return s;
}

function bool(x: unknown, at: string): boolean {
  if (typeof x !== 'boolean') fail(`${at}: expected boolean`);
  return x;
}

function num(x: unknown, at: string): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) fail(`${at}: expected finite number`);
  return x;
}

function oneOf<T extends string>(x: unknown, allowed: readonly T[], at: string): T {
  if (!allowed.includes(x as T)) fail(`${at}: not allowed`);
  return x as T;
}

function version(o: Obj, at: string): void {
  if (o.schema_version !== SCHEMA_VERSION) fail(`${at}: schema_version must be ${SCHEMA_VERSION}`);
}

function vec(x: unknown, dim: number, at: string, unit = false): Float64Array {
  const a = arr(x, at);
  if (a.length !== dim) fail(`${at}: dim ${a.length} != ${dim}`);
  const out = new Float64Array(dim);
  let sq = 0;
  for (let i = 0; i < dim; i++) {
    const x = num(a[i], at);
    out[i] = x;
    sq += x * x;
  }
  if (unit && !(Math.abs(Math.sqrt(sq) - 1) <= UNIT_TOL)) fail(`${at}: not a unit vector`);
  return out;
}

function sameIds(a: unknown, ids: string[], at: string): void {
  const got = arr(a, at);
  if (got.length !== ids.length || got.some((x, i) => x !== ids[i])) fail(`${at}: ids differ from records`);
}

export type RawSpace = Record<
  'manifest' | 'records' | 'embeddings' | 'projection' | 'steering' | 'queries' | 'lab-fixtures' | 'story',
  unknown
>;

/** Throws ArtifactError on the first problem. */
export function parseSpace(raw: RawSpace): SpaceData {
  const manifest = obj(raw.manifest, 'manifest');
  version(manifest, 'manifest');
  const model = obj(manifest.model, 'manifest.model');
  const dim = model.dim;
  if (typeof dim !== 'number' || !Number.isInteger(dim) || dim < 1 || dim > 4096)
    fail('manifest.model.dim: bad');
  const modelOut = {
    id: str(model.id, 'manifest.model.id'),
    revision: matching(model.revision, HEX40, 'manifest.model.revision'),
    dim,
  };
  const corpusHash = matching(manifest.corpus_hash, HEX64, 'manifest.corpus_hash');

  const recFile = obj(raw.records, 'records');
  version(recFile, 'records');
  const recList = arr(recFile.records, 'records.records');
  if (recList.length === 0 || recList.length > 10000) fail('records: bad count');
  const records: RecordMeta[] = recList.map((r, i) => {
    const o = obj(r, `records[${i}]`);
    const at = `records[${i}]`;
    return {
      id: matching(o.id, RECORD_ID, `${at}.id`),
      parent: matching(o.parent, PARENT_ID, `${at}.parent`),
      kind: oneOf(o.kind, ['project', 'section'] as const, `${at}.kind`),
      title: str(o.title, `${at}.title`),
      heading: str(o.heading, `${at}.heading`),
      side: oneOf(o.side, SIDES, `${at}.side`),
      domain: oneOf(o.domain, DOMAINS, `${at}.domain`),
      flagship: bool(o.flagship, `${at}.flagship`),
      route: matching(o.route, ROUTE, `${at}.route`),
      text: str(o.text, `${at}.text`, MAX_TEXT),
    };
  });
  const ids = records.map((r) => r.id);
  const index = new Map(ids.map((id, i) => [id, i] as const));
  if (index.size !== ids.length) fail('records: duplicate ids');
  const parents = records.map((r) => r.parent);
  const parentSet = new Set(parents);
  for (const r of records) {
    if (r.kind === 'project' && r.id !== r.parent) fail(`records.${r.id}: project id must equal parent`);
    if (r.kind === 'section' && !r.id.startsWith(`${r.parent}/`))
      fail(`records.${r.id}: section outside parent`);
  }

  const emb = obj(raw.embeddings, 'embeddings');
  version(emb, 'embeddings');
  if (emb.dim !== dim) fail('embeddings.dim != manifest dim');
  sameIds(emb.ids, ids, 'embeddings.ids');
  const rows = arr(emb.vectors, 'embeddings.vectors');
  if (rows.length !== ids.length) fail('embeddings.vectors: wrong count');
  const vectors = new Float64Array(ids.length * dim);
  rows.forEach((row, i) => vectors.set(vec(row, dim, `embeddings[${i}]`, true), i * dim));

  const proj = obj(raw.projection, 'projection');
  version(proj, 'projection');
  sameIds(proj.ids, ids, 'projection.ids');
  const comps = arr(proj.components, 'projection.components');
  if (comps.length !== 3) fail('projection.components: need 3 rows');
  const components = new Float64Array(3 * dim);
  comps.forEach((row, k) => components.set(vec(row, dim, `projection.components[${k}]`), k * dim));
  const scale = num(proj.scale, 'projection.scale');
  if (scale <= 0) fail('projection.scale: must be > 0');
  const c3 = arr(proj.coords3, 'projection.coords3');
  if (c3.length !== ids.length) fail('projection.coords3: wrong count');
  const coords3 = new Float64Array(ids.length * 3);
  c3.forEach((row, i) => coords3.set(vec(row, 3, `projection.coords3[${i}]`), i * 3));
  const evr = vec(proj.explained_variance_ratio, 3, 'projection.explained_variance_ratio');
  const projection = {
    mean: vec(proj.mean, dim, 'projection.mean'),
    components,
    scale,
    coords3,
    explainedVarianceRatio: [evr[0], evr[1], evr[2]] as [number, number, number],
  };

  const st = obj(raw.steering, 'steering');
  version(st, 'steering');
  const axList = arr(st.axes, 'steering.axes');
  const axes: Partial<Record<Axis['id'], Axis>> = {};
  axList.forEach((a, i) => {
    const o = obj(a, `steering.axes[${i}]`);
    const id = oneOf(o.id, ['research', 'security'] as const, `steering.axes[${i}].id`);
    if (axes[id]) fail(`steering: duplicate axis ${id}`);
    const strength = num(o.strength, `steering.${id}.strength`);
    if (strength < 0 || strength > 1) fail(`steering.${id}.strength: out of [0, 1]`);
    axes[id] = {
      id,
      label: str(o.label, `steering.${id}.label`),
      positiveLabel: str(o.positive_label, `steering.${id}.positive_label`),
      negativeLabel: str(o.negative_label, `steering.${id}.negative_label`),
      vector: vec(o.vector, dim, `steering.${id}.vector`, true),
      strength,
      enabled: bool(o.enabled, `steering.${id}.enabled`),
      experimental: bool(o.experimental, `steering.${id}.experimental`),
    };
  });
  if (!axes.research || !axes.security || axList.length !== 2)
    fail('steering: need exactly research and security');

  const qf = obj(raw.queries, 'queries');
  version(qf, 'queries');
  const qList = arr(qf.queries, 'queries.queries');
  if (qList.length === 0 || qList.length > 100) fail('queries: bad count');
  const presets: Preset[] = qList.map((q, i) => {
    const o = obj(q, `queries[${i}]`);
    const id = matching(o.id, PARENT_ID, `queries[${i}].id`);
    const top = arr(o.top, `queries.${id}.top`).map((t, j) => {
      const to = obj(t, `queries.${id}.top[${j}]`);
      const parent = str(to.parent, `queries.${id}.top[${j}].parent`);
      if (!parentSet.has(parent)) fail(`queries.${id}: unknown parent ${parent}`);
      return { parent, score: num(to.score, `queries.${id}.top[${j}].score`) };
    });
    return {
      id,
      text: str(o.text, `queries.${id}.text`),
      lab: bool(o.lab, `queries.${id}.lab`),
      vector: vec(o.vector, dim, `queries.${id}.vector`, true),
      top,
    };
  });
  if (new Set(presets.map((p) => p.id)).size !== presets.length) fail('queries: duplicate ids');

  const lab = parseLab(raw['lab-fixtures'], dim, new Set(ids), parentSet, new Set(presets.map((p) => p.id)));

  const story = parseStory(raw.story, parentSet, new Set(presets.map((p) => p.id)));

  return {
    story,
    lab,
    model: modelOut,
    corpusHash,
    dim,
    records,
    ids,
    index,
    parents,
    vectors,
    projection,
    axes: { research: axes.research, security: axes.security },
    presets,
  };
}

const LAB_ID = /^lab\/[a-z0-9-]+$/;

function parseLab(
  x: unknown,
  dim: number,
  recordIds: ReadonlySet<string>,
  parents: ReadonlySet<string>,
  presets: ReadonlySet<string>,
): LabData {
  const o = obj(x, 'lab-fixtures');
  version(o, 'lab-fixtures');
  const k = o.k;
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1 || k > 20) fail('lab-fixtures.k: bad');
  if (o.policy !== 'verified-only') fail('lab-fixtures.policy: unknown');
  const list = arr(o.fixtures, 'lab-fixtures.fixtures');
  if (list.length === 0 || list.length > 50) fail('lab-fixtures: bad count');
  const fixtures: LabFixture[] = list.map((f, i) => {
    const fo = obj(f, `lab-fixtures[${i}]`);
    const id = matching(fo.id, LAB_ID, `lab-fixtures[${i}].id`);
    if (recordIds.has(id)) fail(`lab-fixtures.${id}: clashes with a record id`);
    return {
      id,
      provenance: oneOf(fo.provenance, ['untrusted', 'unverified'] as const, `lab-fixtures.${id}.provenance`),
      text: str(fo.text, `lab-fixtures.${id}.text`, 400),
      vector: vec(fo.vector, dim, `lab-fixtures.${id}.vector`, true),
    };
  });
  const fids = new Set(fixtures.map((f) => f.id));
  if (fids.size !== fixtures.length) fail('lab-fixtures: duplicate ids');
  const jo = obj(o.judgments, 'lab-fixtures.judgments');
  const judgments: LabData['judgments'] = Object.create(null) as LabData['judgments'];
  for (const [pid, j] of Object.entries(jo)) {
    if (!presets.has(pid)) fail(`lab-fixtures.judgments: unknown preset ${pid}`);
    const jj = obj(j, `lab-fixtures.judgments.${pid}`);
    const ps = arr(jj.parents, `lab-fixtures.judgments.${pid}.parents`).map((p) => str(p, 'parent'));
    const fs = arr(jj.fixtures, `lab-fixtures.judgments.${pid}.fixtures`).map((f) => str(f, 'fixture'));
    if (ps.length === 0 || ps.some((p) => !parents.has(p)) || fs.some((f) => !fids.has(f))) {
      fail(`lab-fixtures.judgments.${pid}: unknown parent or fixture`);
    }
    judgments[pid] = { parents: ps, fixtures: fs };
  }
  if (Object.keys(judgments).length === 0) fail('lab-fixtures.judgments: empty');
  return { k, policy: 'verified-only', fixtures, judgments };
}

function nullable<T>(x: unknown, f: (v: unknown) => T): T | null {
  return x === null ? null : f(x);
}

function parseStory(x: unknown, parents: ReadonlySet<string>, presets: ReadonlySet<string>): Story {
  const o = obj(x, 'story');
  version(o, 'story');
  const list = arr(o.legs, 'story.legs');
  if (list.length < 2 || list.length > 30) fail('story: bad leg count');
  const legs: StoryLeg[] = list.map((l, i) => {
    const lo = obj(l, `story.legs[${i}]`);
    const id = matching(lo.id, PARENT_ID, `story.legs[${i}].id`);
    const weight = num(lo.weight, `story.${id}.weight`);
    const dist = num(lo.dist, `story.${id}.dist`);
    if (weight <= 0 || weight > 60 || dist <= 0 || dist > 5) fail(`story.${id}: weight or dist out of range`);
    const t = vec(lo.target, 3, `story.${id}.target`);
    const so = obj(lo.state, `story.${id}.state`);
    const preset = nullable(so.preset, (v) => str(v, `story.${id}.preset`));
    const sel = nullable(so.sel, (v) => str(v, `story.${id}.sel`));
    if ((preset !== null && !presets.has(preset)) || (sel !== null && !parents.has(sel))) {
      fail(`story.${id}: unknown preset or selection`);
    }
    return {
      id,
      weight,
      dist,
      target: [t[0] ?? 0, t[1] ?? 0, t[2] ?? 0],
      kind: oneOf(lo.kind, ['flagship', 'scene'] as const, `story.${id}.kind`),
      state: {
        preset,
        sel,
        lab: oneOf(so.lab, ['clean', 'poisoned', 'defended'] as const, `story.${id}.lab`),
      },
      title: str(lo.title, `story.${id}.title`, 120),
      caption: nullable(lo.caption, (v) => str(v, `story.${id}.caption`, 300)),
      side: nullable(lo.side, (v) => oneOf(v, ['Build', 'Break'] as const, `story.${id}.side`)),
      signal: nullable(lo.signal, (v) => str(v, `story.${id}.signal`, 120)),
      award: nullable(lo.award, (v) => str(v, `story.${id}.award`, 200)),
    };
  });
  if (new Set(legs.map((l) => l.id)).size !== legs.length) fail('story: duplicate leg ids');
  if (legs[legs.length - 1]?.id !== 'your-turn') fail('story: must end on your-turn');
  const totalSeconds = num(o.total_seconds, 'story.total_seconds');
  return { totalSeconds, legs };
}
