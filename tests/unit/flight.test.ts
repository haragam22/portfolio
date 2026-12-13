// Phase 8: free flight never captures keys from inputs; Esc always exits; the integrator is sane.
import { describe, expect, it } from 'vitest';
import {
  BOUND,
  PITCH_LIMIT,
  SPEED,
  TAU_IN,
  fromCamera,
  isEditable,
  keyAction,
  look,
  lookTarget,
  step,
  type Flight,
  type FlightKey,
} from '../../src/features/flight/flight';

const at0: Flight = { pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, pitch: 0 };
const run = (f: Flight, keys: FlightKey[], seconds: number) => {
  let s = f;
  const held = new Set(keys);
  for (let t = 0; t < seconds; t += 1 / 60) s = step(s, held, 1 / 60);
  return s;
};

describe('keys', () => {
  it('maps WASD, Q/E and Shift', () => {
    expect(keyAction('w', null)).toEqual({ kind: 'hold', key: 'forward' });
    expect(keyAction('A', null)).toEqual({ kind: 'hold', key: 'left' });
    expect(keyAction('e', null)).toEqual({ kind: 'hold', key: 'up' });
    expect(keyAction('q', null)).toEqual({ kind: 'hold', key: 'down' });
    expect(keyAction('Shift', null)).toEqual({ kind: 'hold', key: 'boost' });
    expect(keyAction('x', null)).toBeNull();
  });
  it('never captures keys from inputs, selects, textareas, sliders or contenteditable', () => {
    for (const target of [
      { tagName: 'INPUT' },
      { tagName: 'input' },
      { tagName: 'TEXTAREA' },
      { tagName: 'SELECT' },
      { tagName: 'DIV', isContentEditable: true },
    ]) {
      expect(isEditable(target)).toBe(true);
      for (const k of ['w', 'a', 's', 'd', 'q', 'e', 'Shift']) expect(keyAction(k, target)).toBeNull();
    }
    expect(isEditable({ tagName: 'BUTTON' })).toBe(false);
    expect(isEditable(null)).toBe(false);
  });
  it('Escape always exits, even from an input', () => {
    expect(keyAction('Escape', null)).toEqual({ kind: 'exit' });
    expect(keyAction('Escape', { tagName: 'INPUT' })).toEqual({ kind: 'exit' });
  });
});

describe('integrator', () => {
  it('W moves along the view direction (yaw 0 looks down −z)', () => {
    const f = run(at0, ['forward'], 1);
    expect(f.pos[2]).toBeLessThan(-0.3);
    expect(Math.abs(f.pos[0])).toBeLessThan(1e-9);
  });
  it('eases in over ~250 ms and coasts out over ~600 ms', () => {
    const f = run(at0, ['forward'], TAU_IN);
    expect(-f.vel[2] / SPEED).toBeGreaterThan(0.55);
    expect(-f.vel[2] / SPEED).toBeLessThan(0.7);
    const cruising = run(at0, ['forward'], 2);
    const coast = run(cruising, [], 0.6);
    expect(-coast.vel[2] / SPEED).toBeGreaterThan(0.3); // still moving: inertia out is slower than in
    expect(-coast.vel[2] / SPEED).toBeLessThan(0.45);
  });
  it('Shift boosts', () => {
    expect(-run(at0, ['forward', 'boost'], 2).vel[2]).toBeGreaterThan(-run(at0, ['forward'], 2).vel[2] * 2);
  });
  it('Q and E move straight down and up', () => {
    expect(run(at0, ['up'], 1).pos[1]).toBeGreaterThan(0.3);
    expect(run(at0, ['down'], 1).pos[1]).toBeLessThan(-0.3);
  });
  it('stays inside the map and never produces NaN', () => {
    const far = run(at0, ['forward', 'boost'], 30);
    expect(Math.abs(far.pos[2])).toBeLessThanOrEqual(BOUND);
    const bad = step(at0, new Set(['forward']), Number.NaN);
    expect(bad.pos.every(Number.isFinite)).toBe(true);
  });
  it('look clamps pitch and ignores bad deltas', () => {
    expect(look(at0, 0, -1e6).pitch).toBe(PITCH_LIMIT);
    expect(look(at0, 0, 1e6).pitch).toBe(-PITCH_LIMIT);
    expect(look(at0, Number.NaN, Number.NaN)).toEqual(at0);
  });
  it('starting from a camera keeps its view', () => {
    const f = fromCamera([1, 2, 3], [1, 2, 2]);
    const t = lookTarget(f);
    expect(t[0]).toBeCloseTo(1, 10);
    expect(t[1]).toBeCloseTo(2, 10);
    expect(t[2]).toBeCloseTo(2, 10);
  });
});
