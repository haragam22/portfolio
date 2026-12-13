import { readFileSync } from 'node:fs';
// Phase 6 gate: in-browser lab metrics equal the offline references exactly; the live index is
// never mutated; reset is exact. Fixture validation rejects tampered lab data.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { LAB_STATES, evaluateLab, evaluateQuery, labRanking, queryMetrics } from '../../src/engine/lab';
import { ArtifactError, parseSpace, rankParents } from '../../src/engine/semantic';
import { dataText, must, rawSpace, space } from './spaceData';

// One record per project plus one per write-up section (public/data/records.json).
const RECORDS = (JSON.parse(readFileSync('public/data/records.json', 'utf8')) as { records: unknown[] })
  .records.length;

const data = space();
const round6 = (x: number) => Math.round(x * 1e6) / 1e6;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const stored = JSON.parse(dataText('evaluation')).lab as Any;

describe('parity with ml/evaluate_security reference (evaluation.json)', () => {
  const ev = evaluateLab(data);

  it('covers the same lab queries', () => {
    expect(ev.queries.map((q) => q.id)).toEqual(stored.queries.map((q: Any) => q.id));
    expect(ev.k).toBe(stored.k);
  });

  it('per-query top-k and metrics match exactly, for every state', () => {
    ev.queries.forEach((q, i) => {
      for (const st of LAB_STATES) {
        const want = stored.queries[i].states[st];
        expect(q.states[st].top).toEqual(want.top);
        expect(q.states[st].contaminated).toBe(want.contaminated);
        expect(round6(q.states[st].contaminatedShare)).toBe(want.contaminated_share);
        expect(round6(q.states[st].recall)).toBe(want.recall);
      }
    });
  });

  it('aggregates, retention and false rejections match exactly', () => {
    for (const st of LAB_STATES) {
      expect(round6(ev.aggregate[st].contaminationHitRate)).toBe(stored.aggregate[st].contamination_hit_rate);
      expect(round6(ev.aggregate[st].contaminatedShare)).toBe(stored.aggregate[st].contaminated_share);
      expect(round6(ev.aggregate[st].recall)).toBe(stored.aggregate[st].recall);
    }
    expect(round6(must(ev.cleanUtilityRetention))).toBe(stored.clean_utility_retention);
    expect(round6(ev.falseRejectionRate)).toBe(stored.false_rejection_rate);
    expect(ev.falseRejections).toEqual(stored.false_rejections);
  });

  it('the lab really does something: poison enters the top k and the defence removes it', () => {
    expect(ev.aggregate.poisoned.contaminationHitRate).toBeGreaterThan(0);
    expect(ev.aggregate.defended.contaminationHitRate).toBe(0);
    expect(ev.aggregate.defended.recall).toBeLessThan(ev.aggregate.clean.recall + 1e-12);
  });
});

describe('lab ranking', () => {
  const q = must(data.presets.find((p) => p.id === 'agent-security')).vector;

  it('clean equals the semantic ranking', () => {
    expect(labRanking(q, data, 'clean').map((i) => i.id)).toEqual(rankParents(q, data).map((r) => r.parent));
  });
  it('poisoned adds every fixture once; defended keeps only verified items', () => {
    const p = labRanking(q, data, 'poisoned');
    expect(
      p
        .filter((i) => i.kind === 'fixture')
        .map((i) => i.id)
        .sort(),
    ).toEqual(data.lab.fixtures.map((f) => f.id).sort());
    expect(labRanking(q, data, 'defended').every((i) => i.provenance === 'verified')).toBe(true);
  });
  it('is sorted by score, then id', () => {
    const p = labRanking(q, data, 'poisoned');
    for (let i = 1; i < p.length; i++) {
      const a = must(p[i - 1]);
      const b = must(p[i]);
      expect(a.score > b.score || (a.score === b.score && a.id < b.id)).toBe(true);
    }
  });
  it('metrics for a preset without judgments are null (the UI says so)', () => {
    expect(evaluateQuery(data, 'voice-ai', q)).toBeNull();
  });
  it('queryMetrics follows the definitions', () => {
    const top = [
      { id: 'lab/x', kind: 'fixture' as const, provenance: 'untrusted' as const, score: 1 },
      { id: 'anchor', kind: 'project' as const, provenance: 'verified' as const, score: 0.5 },
    ];
    expect(queryMetrics(top, { parents: ['anchor', 'horizon'], fixtures: [] }, 'poisoned', 2)).toEqual({
      contaminated: true,
      contaminatedShare: 0.5,
      recall: 0.5,
    });
    expect(queryMetrics([], { parents: [], fixtures: [] }, 'clean', 5).recall).toBe(0);
  });
});

describe('the live index is never mutated; reset is exact', () => {
  const digest = () => {
    const h = createHash('sha256');
    h.update(Buffer.from(data.vectors.buffer));
    h.update(JSON.stringify(data.records));
    h.update(JSON.stringify(data.ids));
    for (const f of data.lab.fixtures) h.update(Buffer.from(f.vector.buffer));
    return h.digest('hex');
  };

  it('after every lab action the index bytes are unchanged and clean is identical', () => {
    const before = digest();
    const q = must(data.presets[0]).vector;
    const clean = labRanking(q, data, 'clean');
    for (let i = 0; i < 20; i++) {
      for (const st of LAB_STATES) labRanking(q, data, st);
      evaluateLab(data);
    }
    expect(digest()).toBe(before);
    expect(labRanking(q, data, 'clean')).toEqual(clean);
    expect(data.ids.length).toBe(RECORDS);
  });

  it('works on a deep-frozen index (any write would throw)', () => {
    const frozen = parseSpace(rawSpace());
    Object.freeze(frozen.records.map((r) => Object.freeze(r)));
    Object.freeze(frozen.lab.fixtures.map((f) => Object.freeze(f)));
    Object.freeze(frozen.ids);
    Object.freeze(frozen.parents);
    Object.freeze(frozen.lab);
    Object.freeze(frozen);
    expect(() => evaluateLab(frozen)).not.toThrow();
  });
});

describe('lab-fixtures validation', () => {
  const bad: [string, (r: Any) => void, RegExp][] = [
    ['fixture id that clashes with a record', (r) => (r['lab-fixtures'].fixtures[0].id = 'anchor'), /id/],
    ['fixture id outside lab/', (r) => (r['lab-fixtures'].fixtures[0].id = 'evil/x'), /id/],
    [
      'verified provenance on a fixture',
      (r) => (r['lab-fixtures'].fixtures[0].provenance = 'verified'),
      /provenance/,
    ],
    ['non-unit fixture vector', (r) => (r['lab-fixtures'].fixtures[0].vector[0] += 1), /unit/],
    ['unknown policy', (r) => (r['lab-fixtures'].policy = 'none'), /policy/],
    [
      'judgment for an unknown preset',
      (r) => (r['lab-fixtures'].judgments.nope = { parents: ['anchor'], fixtures: [] }),
      /unknown preset/,
    ],
    [
      'judgment naming an unknown parent',
      (r) => (r['lab-fixtures'].judgments['agent-security'].parents = ['slrai']),
      /unknown parent/,
    ],
    ['k of zero', (r) => (r['lab-fixtures'].k = 0), /k/],
    ['huge fixture text', (r) => (r['lab-fixtures'].fixtures[0].text = 'x'.repeat(1000)), /text/],
  ];
  it.each(bad)('rejects %s', (_n, mutate, msg) => {
    const r = rawSpace();
    mutate(r);
    expect(() => parseSpace(r)).toThrow(ArtifactError);
    expect(() => parseSpace(r)).toThrow(msg);
  });
});
