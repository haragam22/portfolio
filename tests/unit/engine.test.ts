// Phase 4 gate: browser ranking and projection match the Python reference outputs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  normalize,
  projectDirection,
  projectPoint,
  rankParents,
  steer,
  topRecords,
  type ParentScore,
  type SpaceData,
} from '../../src/engine/semantic';
import { must, space } from './spaceData';

interface Fixture {
  coords3: number[][];
  cases: {
    preset: string;
    steer: [number, number];
    top: { parent: string; score: number }[];
    point3: number[];
  }[];
}
const fixture = JSON.parse(
  readFileSync(join(process.cwd(), 'tests', 'fixtures', 'parity.json'), 'utf8'),
) as Fixture;
const data = space();
const preset = (id: string) =>
  must(
    data.presets.find((p) => p.id === id),
    id,
  );

/** Same parents in the same order, except two neighbours may swap when their scores tie within tol. */
function expectSameRanking(got: ParentScore[], want: { parent: string; score: number }[], tol: number) {
  expect(got.length).toBe(want.length);
  for (let i = 0; i < want.length; i++) {
    const g = must(got[i]);
    const w = must(want[i]);
    expect(Math.abs(g.score - w.score)).toBeLessThan(tol);
    if (g.parent !== w.parent) {
      const other = must(want.find((x) => x.parent === g.parent));
      expect(Math.abs(other.score - w.score)).toBeLessThan(tol);
    }
  }
}

describe('parity with Python reference outputs', () => {
  it('has a reference for every preset at every pad position', () => {
    expect(data.presets.length).toBe(6);
    for (const p of data.presets) expect(fixture.cases.filter((c) => c.preset === p.id).length).toBe(27);
  });

  it.each(data.presets.map((p) => p.id))('ranks preset %s exactly as queries.json', (id) => {
    const p = preset(id);
    const got = rankParents(p.vector, data);
    // queries.json scores were computed before rounding to 6 decimals; observed error ~1e-6.
    // queries.json keeps the top TOP_K (6, ml/avyakt_ml/artifacts.py); the engine ranks every project.
    expect(got.slice(0, p.top.length).map((g) => g.parent)).toEqual(p.top.map((t) => t.parent));
    got
      .slice(0, p.top.length)
      .forEach((g, i) => expect(Math.abs(g.score - must(p.top[i]).score)).toBeLessThan(1e-4));
  });

  it('projects every record onto its stored projection.json coordinates', () => {
    for (let i = 0; i < data.ids.length; i++) {
      const pt = projectPoint(data.vectors.subarray(i * data.dim, (i + 1) * data.dim), data.projection);
      for (let k = 0; k < 3; k++) {
        expect(Math.abs(must(pt[k]) - must(data.projection.coords3[i * 3 + k]))).toBeLessThan(1e-4);
        expect(Math.abs(must(pt[k]) - must(must(fixture.coords3[i])[k]))).toBeLessThan(2e-6);
      }
    }
  });

  it('matches Python steered rankings and query points for every preset and pad', () => {
    expect(fixture.cases.length).toBe(data.presets.length * 27);
    for (const c of fixture.cases) {
      const q = steer(preset(c.preset).vector, c.steer, data.axes);
      expectSameRanking(rankParents(q, data), c.top, 2e-6);
      const pt = projectPoint(q, data.projection);
      for (let k = 0; k < 3; k++) expect(Math.abs(must(pt[k]) - must(c.point3[k]))).toBeLessThan(2e-6);
    }
  });

  it('steering really moves rankings (the fixture is not trivially the centre ranking)', () => {
    const moved = fixture.cases.filter((c) => {
      const centre = must(
        fixture.cases.find((d) => d.preset === c.preset && d.steer[0] === 0 && d.steer[1] === 0),
      );
      return c.top.map((t) => t.parent).join() !== centre.top.map((t) => t.parent).join();
    });
    expect(moved.length).toBeGreaterThan(10);
  });
});

describe('steer', () => {
  const q0 = preset('agent-security').vector;
  it('is the identity at the centre of the pad', () => {
    const q = steer(q0, [0, 0], data.axes);
    q.forEach((x, i) => expect(x).toBeCloseTo(must(q0[i]), 5));
  });
  it('clamps the pad to [-1, 1]', () => {
    expect(steer(q0, [1.5, -2], data.axes)).toEqual(steer(q0, [1, -1], data.axes));
  });
  it('treats NaN as the centre', () => {
    expect(steer(q0, [Number.NaN, Number.NaN], data.axes)).toEqual(steer(q0, [0, 0], data.axes));
  });
  it('returns a unit vector', () => {
    const q = steer(q0, [0.7, -0.4], data.axes);
    expect(Math.hypot(...q)).toBeCloseTo(1, 10);
  });
  it('ignores a disabled axis', () => {
    const axes = { ...data.axes, security: { ...data.axes.security, enabled: false } };
    expect(steer(q0, [0.5, 1], axes)).toEqual(steer(q0, [0.5, 0], data.axes));
  });
  it('pulls the query toward the positive side of the security axis', () => {
    const dotS = (q: Float64Array) => q.reduce((s, x, i) => s + x * must(data.axes.security.vector[i]), 0);
    expect(dotS(steer(q0, [0, 1], data.axes))).toBeGreaterThan(dotS(steer(q0, [0, -1], data.axes)));
  });
  it('falls back to q0 when the sum is degenerate', () => {
    const v = new Float64Array([1, 0]);
    const axes = {
      research: { ...data.axes.research, vector: new Float64Array([-1, 0]), strength: 1, enabled: true },
      security: { ...data.axes.security, vector: new Float64Array([0, 1]), strength: 1, enabled: false },
    };
    expect([...steer(v, [1, 0], axes)]).toEqual([1, 0]);
  });
});

describe('ranking tie-breaks', () => {
  // Four 2-D records: a and b tie exactly, c is a's child with the same score.
  const tiny: Pick<SpaceData, 'vectors' | 'dim' | 'ids' | 'parents'> = {
    dim: 2,
    ids: ['b', 'a', 'a/x', 'c'],
    parents: ['b', 'a', 'a', 'c'],
    vectors: new Float64Array([1, 0, 1, 0, 1, 0, 0, 1]),
  };
  it('orders equal parent scores by id, not by data order', () => {
    expect(rankParents([1, 0], tiny).map((r) => r.parent)).toEqual(['a', 'b', 'c']);
  });
  it('keeps the first record in data order as the best child on a tie', () => {
    expect(must(rankParents([1, 0], tiny).find((r) => r.parent === 'a')).bestId).toBe('a');
  });
  it('aggregates by best child so a parent appears once', () => {
    const r = rankParents([0.6, 0.8], tiny);
    expect(r.map((x) => x.parent).sort()).toEqual(['a', 'b', 'c']);
  });
  it('orders records by score then id, and caps k', () => {
    expect(topRecords([1, 0], tiny, 3).map((r) => r.id)).toEqual(['a', 'a/x', 'b']);
    expect(topRecords([1, 0], tiny, -1)).toEqual([]);
  });
  it('reports the best child for a parent', () => {
    const r = rankParents(preset('voice-ai').vector, data);
    for (const x of r) expect(data.parents[must(data.index.get(x.bestId))]).toBe(x.parent);
  });
});

describe('vectors and projection', () => {
  it('normalize rejects zero and non-finite vectors', () => {
    expect(normalize([0, 0])).toBeNull();
    expect(normalize([Number.NaN, 1])).toBeNull();
    expect([...must(normalize([3, 4]))]).toEqual([0.6, 0.8]);
  });
  it('projectDirection is the linear part of projectPoint', () => {
    const v = data.axes.research.vector;
    const shifted = data.projection.mean.map((m, i) => m + must(v[i]));
    const a = projectPoint(shifted, data.projection);
    const b = projectDirection(v, data.projection);
    for (let k = 0; k < 3; k++) expect(a[k]).toBeCloseTo(b[k] as number, 10);
  });
});
