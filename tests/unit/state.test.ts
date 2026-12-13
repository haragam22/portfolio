// Phase 4 gate: SpaceState reducer and the URL codec (round-trips; invalid input → defaults, fuzzed).
import { describe, expect, it } from 'vitest';
import {
  AUTOPILOT_STATES,
  LAB_STATES,
  contextFrom,
  createReducer,
  decodeUrl,
  defaultState,
  encodeUrl,
  type SpaceContext,
  type SpaceState,
} from '../../src/state';
import { space } from './spaceData';

const data = space();
const LEGS = ['open', 'poison', 'defend'];
const ctx: SpaceContext = contextFrom(data, LEGS);
const reduce = createReducer(ctx);
const D = defaultState(ctx);

/** Deterministic PRNG (mulberry32) so a failing fuzz case reproduces. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function expectValid(s: SpaceState) {
  expect(ctx.presets).toContain(s.presetId);
  for (const x of s.steer) {
    expect(Number.isFinite(x)).toBe(true);
    expect(x).toBeGreaterThanOrEqual(-1);
    expect(x).toBeLessThanOrEqual(1);
    expect(Object.is(x, -0)).toBe(false);
    expect(Math.round(x * 100) / 100).toBe(x);
  }
  expect(LAB_STATES).toContain(s.lab);
  expect(s.selectedId === null || ctx.ids.has(s.selectedId)).toBe(true);
  expect(s.storyLeg === null || LEGS.includes(s.storyLeg)).toBe(true);
}

function urlFields(s: SpaceState) {
  return { presetId: s.presetId, steer: s.steer, lab: s.lab, selectedId: s.selectedId, storyLeg: s.storyLeg };
}

describe('defaults', () => {
  it('starts on the first preset, centred, clean, nothing selected, Your turn', () => {
    expect(D).toEqual({
      presetId: 'agent-security',
      steer: [0, 0],
      lab: 'clean',
      selectedId: null,
      drawerTab: 'case',
      storyLeg: null,
      autopilot: 'off',
      flight: false,
    });
  });
  it('builds the context from the artifacts', () => {
    expect(ctx.presets.length).toBe(6);
    expect(ctx.ids.has('anchor')).toBe(true);
    expect(ctx.ids.has('anchor/problem')).toBe(true);
  });
});

describe('reducer', () => {
  it('sets a known preset and ignores an unknown one', () => {
    expect(reduce(D, { type: 'preset', id: 'voice-ai' }).presetId).toBe('voice-ai');
    expect(reduce(D, { type: 'preset', id: 'slrai' })).toBe(D);
  });
  it('clamps the pad and ignores non-finite values', () => {
    expect(reduce(D, { type: 'steer', value: [3, -7] }).steer).toEqual([1, -1]);
    expect(reduce(D, { type: 'steer', value: [0.25, -0.5] }).steer).toEqual([0.25, -0.5]);
    expect(reduce(D, { type: 'steer', value: [Number.NaN, 0] })).toBe(D);
    expect(reduce(D, { type: 'steer', value: [Infinity, 0] })).toBe(D);
    expect(Object.is(reduce({ ...D, steer: [1, 1] }, { type: 'steer', value: [-0, 0] }).steer[0], -0)).toBe(
      false,
    );
  });
  it('allowlists lab states and drawer tabs', () => {
    expect(reduce(D, { type: 'lab', value: 'poisoned' }).lab).toBe('poisoned');
    expect(reduce(D, { type: 'lab', value: 'pwned' as never })).toBe(D);
    expect(reduce(D, { type: 'drawerTab', value: 'why' }).drawerTab).toBe('why');
    expect(reduce(D, { type: 'drawerTab', value: 'html' as never })).toBe(D);
  });
  it('selects only ids that exist, and can clear', () => {
    const s = reduce(D, { type: 'select', id: 'anchor/problem' });
    expect(s.selectedId).toBe('anchor/problem');
    expect(reduce(D, { type: 'select', id: '<img src=x>' })).toBe(D);
    expect(reduce(s, { type: 'select', id: null }).selectedId).toBeNull();
  });
  it('moves between story legs; Your turn stops the autopilot', () => {
    const onLeg = reduce(D, { type: 'leg', id: 'poison' });
    expect(onLeg.storyLeg).toBe('poison');
    const playing = reduce(onLeg, { type: 'autopilot', value: 'playing' });
    expect(playing.autopilot).toBe('playing');
    const turn = reduce(playing, { type: 'leg', id: null });
    expect(turn).toMatchObject({ storyLeg: null, autopilot: 'off' });
    expect(reduce(D, { type: 'leg', id: 'nope' })).toBe(D);
  });
  it('allows free flight only in Your turn, and a story leg ends it', () => {
    const flying = reduce(D, { type: 'flight', value: true });
    expect(flying.flight).toBe(true);
    expect(reduce(flying, { type: 'leg', id: 'open' }).flight).toBe(false);
    const onLeg = reduce(D, { type: 'leg', id: 'open' });
    expect(reduce(onLeg, { type: 'flight', value: true })).toBe(onLeg);
  });
  it('cannot play the autopilot in Your turn', () => {
    expect(reduce(D, { type: 'autopilot', value: 'playing' })).toBe(D);
    expect(AUTOPILOT_STATES).toContain('paused');
  });
  it('resets to defaults and ignores unknown actions', () => {
    const s = reduce(reduce(D, { type: 'preset', id: 'voice-ai' }), { type: 'lab', value: 'defended' });
    expect(reduce(s, { type: 'reset' })).toEqual(D);
    expect(reduce(s, { type: 'eval', code: 'x' } as never)).toBe(s);
  });
  it('never mutates the input state', () => {
    const frozen = Object.freeze({ ...D, steer: Object.freeze([0, 0]) as unknown as [number, number] });
    expect(() => reduce(frozen, { type: 'steer', value: [0.5, 0.5] })).not.toThrow();
    expect(frozen.steer).toEqual([0, 0]);
  });
});

describe('URL codec', () => {
  it('decodes a full URL', () => {
    const s = decodeUrl('?q=voice-ai&steer=0.5,-0.25&lab=poisoned&sel=gallasaathi', '#leg-poison', ctx);
    expect(urlFields(s)).toEqual({
      presetId: 'voice-ai',
      steer: [0.5, -0.25],
      lab: 'poisoned',
      selectedId: 'gallasaathi',
      storyLeg: 'poison',
    });
  });
  it('encodes defaults as an empty URL', () => {
    expect(encodeUrl(D, ctx)).toEqual({ search: '', hash: '' });
  });
  it('encodes only what differs, in a fixed order', () => {
    const s = {
      ...D,
      presetId: 'voice-ai',
      steer: [0.5, -1] as [number, number],
      selectedId: 'anchor/problem',
      storyLeg: 'open',
    };
    expect(encodeUrl(s, ctx)).toEqual({
      search: '?q=voice-ai&steer=0.5%2C-1&sel=anchor%2Fproblem',
      hash: '#leg-open',
    });
  });

  const invalid: [string, string, string][] = [
    ['unknown preset', '?q=slrai', ''],
    ['clamps out-of-range numbers', '?steer=5,-9', ''],
    ['exponent', '?steer=1e2,0', ''],
    ['Infinity', '?steer=Infinity,0', ''],
    ['NaN', '?steer=NaN,NaN', ''],
    ['hex', '?steer=0x1,0', ''],
    ['three parts', '?steer=0.1,0.2,0.3', ''],
    ['one part', '?steer=0.5', ''],
    ['spaces', '?steer=%200.5,0.5', ''],
    ['unknown lab', '?lab=root', ''],
    ['unknown selection', '?sel=../../etc/passwd', ''],
    ['script in selection', '?sel=%3Cscript%3E', ''],
    ['unknown leg', '', '#leg-nope'],
    ['malformed leg hash', '', '#leg-OPEN'],
    ['javascript hash', '', '#javascript:alert(1)'],
    ['unknown keys', '?x=1&__proto__=a&constructor=b', ''],
    ['very long value', `?q=${'a'.repeat(5000)}`, ''],
  ];
  it.each(invalid)('falls back to defaults on %s', (name, search, hash) => {
    const s = decodeUrl(search, hash, ctx);
    expectValid(s);
    if (name === 'clamps out-of-range numbers') expect(s.steer).toEqual([1, -1]);
    else expect(s).toEqual(D);
  });
  it('rounds the pad to 2 decimals and drops -0', () => {
    expect(decodeUrl('?steer=0.123456,-0.001', '', ctx).steer).toEqual([0.12, 0]);
    expect(Object.is(decodeUrl('?steer=-0,-0.00', '', ctx).steer[0], -0)).toBe(false);
  });
  it('keeps valid fields when others are invalid', () => {
    const s = decodeUrl('?q=voice-ai&steer=bad&lab=nope&sel=anchor', '', ctx);
    expect(urlFields(s)).toEqual({ ...urlFields(D), presetId: 'voice-ai', selectedId: 'anchor' });
  });
  it('uses the first of repeated keys', () => {
    expect(decodeUrl('?q=voice-ai&q=multi-agent', '', ctx).presetId).toBe('voice-ai');
  });
  it('survives non-string input', () => {
    expect(decodeUrl(undefined as never, null as never, ctx)).toEqual(D);
  });

  it('round-trips 5,000 random valid states', () => {
    const r = rng(42);
    const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)] as T;
    const ids = [...ctx.ids];
    for (let i = 0; i < 5000; i++) {
      const s: SpaceState = {
        ...D,
        presetId: pick(ctx.presets),
        steer: [Math.round((r() * 2 - 1) * 100) / 100 || 0, Math.round((r() * 2 - 1) * 100) / 100 || 0],
        lab: pick(LAB_STATES),
        selectedId: r() < 0.3 ? null : pick(ids),
        storyLeg: r() < 0.3 ? null : pick(LEGS),
      };
      const { search, hash } = encodeUrl(s, ctx);
      expect(urlFields(decodeUrl(search, hash, ctx))).toEqual(urlFields(s));
    }
  });

  it('fuzz: 10,000 hostile URLs always decode to a valid state, and decoding is a fixed point', () => {
    const r = rng(7);
    const alphabet = [
      'q',
      's',
      'steer',
      'lab',
      'sel',
      '=',
      '&',
      ',',
      '-',
      '.',
      '0',
      '1',
      '9',
      'e',
      '%',
      '%00',
      '%2C',
      '#',
      'leg-',
      'open',
      'voice-ai',
      'anchor',
      '/',
      '<',
      '"',
      '‮',
      'Ω',
      ' ',
      '+',
      '?',
    ];
    const pieces = [...alphabet, ...ctx.presets, ...LEGS, ...[...ctx.ids].slice(0, 10)];
    for (let i = 0; i < 10000; i++) {
      let search = '?';
      let hash = r() < 0.5 ? '#' : '';
      const n = Math.floor(r() * 12);
      for (let j = 0; j < n; j++) search += pieces[Math.floor(r() * pieces.length)];
      const m = Math.floor(r() * 4);
      for (let j = 0; j < m; j++) hash += pieces[Math.floor(r() * pieces.length)];
      const s = decodeUrl(search, hash, ctx);
      expectValid(s);
      const again = encodeUrl(s, ctx);
      expect(urlFields(decodeUrl(again.search, again.hash, ctx))).toEqual(urlFields(s));
    }
  });

  it('fuzz: structured near-miss values never escape the allowlist', () => {
    const r = rng(99);
    const nums = ['1', '-1', '0.5', '1.0000001', '-1.5', '999', '0.999', '-0', '.5', '5.', '1e0', '١', '0,5'];
    for (let i = 0; i < 3000; i++) {
      const a = nums[Math.floor(r() * nums.length)];
      const b = nums[Math.floor(r() * nums.length)];
      const s = decodeUrl(`?steer=${a},${b}`, '', ctx);
      expectValid(s);
    }
  });
});
