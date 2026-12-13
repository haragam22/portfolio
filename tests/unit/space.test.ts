// Phase 5: what the sandbox shows is derived from the engine only.
import { describe, expect, it, vi } from 'vitest';
import { projectPoint, rankParents, steer } from '../../src/engine/semantic';
import { contextFrom, defaultState, type SpaceState } from '../../src/state';
import {
  computeView,
  equation,
  explain,
  neighbours,
  presetVector,
  regions,
} from '../../src/features/space/derive';
import { createStore } from '../../src/features/space/store';
import { signed } from '../../src/features/space/ui';
import { must, space } from './spaceData';

const data = space();
const ctx = contextFrom(data);
const D = defaultState(ctx);
const at = (over: Partial<SpaceState>): SpaceState => ({ ...D, ...over });

describe('computeView', () => {
  it('equals the engine for every preset and several pad positions', () => {
    for (const p of data.presets) {
      for (const pad of [
        [0, 0],
        [1, -1],
        [-0.4, 0.7],
      ] as [number, number][]) {
        const v = computeView(data, at({ presetId: p.id, steer: pad }));
        const q = steer(p.vector, pad, data.axes);
        expect(v.ranking).toEqual(rankParents(q, data));
        expect(v.base).toEqual(rankParents(p.vector, data));
        expect(v.queryPoint).toEqual(projectPoint(q, data.projection));
      }
    }
  });
  it('falls back to the first preset for an unknown id', () => {
    expect(presetVector(data, 'nope')).toBe(must(data.presets[0]).vector);
  });
});

describe('explain (Why this?)', () => {
  it('reports rank, score and the steering contribution', () => {
    const s = at({ presetId: 'agent-security', steer: [0, 1], selectedId: 'horizon' });
    const v = computeView(data, s);
    const w = must(explain(data, v, s.selectedId));
    const cur = must(v.ranking.find((r) => r.parent === 'horizon'));
    const base = must(v.base.find((r) => r.parent === 'horizon'));
    expect(w.title).toBe('HORIZON');
    expect(w.route).toBe('/work/horizon');
    expect(w.rank).toBe(v.ranking.indexOf(cur) + 1);
    expect(w.baseRank).toBe(v.base.indexOf(base) + 1);
    expect(w.score).toBe(cur.score);
    expect(w.steeringDelta).toBeCloseTo(cur.score - base.score, 12);
    expect(w.bestId).toBe(cur.bestId);
    expect(w.neighbours).toHaveLength(5);
    expect(w.variance3d).toBeGreaterThan(0.2);
    expect(w.variance3d).toBeLessThan(0.5);
  });
  it('accepts a section id and explains its project', () => {
    const v = computeView(data, D);
    expect(must(explain(data, v, 'anchor/problem')).parent).toBe('anchor');
  });
  it('returns null for nothing or an unknown id', () => {
    const v = computeView(data, D);
    expect(explain(data, v, null)).toBeNull();
    expect(explain(data, v, 'nope')).toBeNull();
  });
});

describe('neighbours', () => {
  it('lists other projects only, by cosine, highest first', () => {
    const n = neighbours(data, 'anchor', 5);
    expect(n).toHaveLength(5);
    expect(n.every((x) => x.parent !== 'anchor')).toBe(true);
    for (let i = 1; i < n.length; i++) expect(must(n[i - 1]).score).toBeGreaterThanOrEqual(must(n[i]).score);
  });
  it('is empty for an unknown id', () => {
    expect(neighbours(data, 'nope')).toEqual([]);
  });
});

describe('regions', () => {
  it('has one centroid per domain present, covering every record', () => {
    const r = regions(data);
    expect(r.map((x) => x.domain).sort()).toEqual([...new Set(data.records.map((x) => x.domain))].sort());
    expect(r.reduce((s, x) => s + x.count, 0)).toBe(data.ids.length);
  });
});

describe('equation and formatting', () => {
  it('fills in the pad with the axis strengths', () => {
    expect(equation(data, at({ steer: [0.5, -1] }))).toBe(
      'q = normalize(q₀ + 0.30·v_research − 0.60·v_security)',
    );
    expect(equation(data, D)).toBe('q = normalize(q₀ + 0.00·v_research + 0.00·v_security)');
  });
  it('signs deltas with a real minus', () => {
    expect(signed(0.0123)).toBe('+0.012');
    expect(signed(-0.0123)).toBe('−0.012');
  });
});

describe('store', () => {
  it('notifies only when state changes', () => {
    const store = createStore(ctx, D);
    const fn = vi.fn();
    store.subscribe(fn);
    store.dispatch({ type: 'preset', id: 'nope' });
    expect(fn).not.toHaveBeenCalled();
    store.dispatch({ type: 'preset', id: 'voice-ai' });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(store.get().presetId).toBe('voice-ai');
  });
  it('replace swaps state and unsubscribe stops notifications', () => {
    const store = createStore(ctx, D);
    const fn = vi.fn();
    const off = store.subscribe(fn);
    store.replace(at({ lab: 'poisoned' }));
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    store.dispatch({ type: 'reset' });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
