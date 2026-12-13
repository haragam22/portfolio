import { describe, expect, it } from 'vitest';
import {
  forwardOf,
  glideAt,
  look,
  poseToAngles,
  step,
  type FlyLimits,
  type FlyState,
} from '../../src/features/fly/controls';

const lim: FlyLimits = { speed: 6, accel: 10, min: [-50, 0.6, -50], max: [50, 30, 50], inertia: true };
const at = (s: Partial<FlyState> = {}): FlyState => ({
  pos: [0, 2, 0],
  yaw: 0,
  pitch: 0,
  vel: [0, 0, 0],
  ...s,
});
const len = (v: readonly number[]) => Math.hypot(...v);

describe('fly controls', () => {
  it('looks down -Z at yaw 0 and turns left with positive yaw', () => {
    const f = forwardOf(0, 0);
    expect(f[0]).toBeCloseTo(0);
    expect(f[2]).toBeCloseTo(-1);
    expect(forwardOf(Math.PI / 2, 0)[0]).toBeCloseTo(-1);
    expect(forwardOf(0, 0.5)[1]).toBeGreaterThan(0);
  });

  it('turns with the mouse and never flips over the top', () => {
    const s = look(at(), 100, -10_000, 0.002);
    expect(s.yaw).toBeCloseTo(-0.2);
    expect(s.pitch).toBeLessThanOrEqual(1.48);
    expect(look(at(), 0, 10_000, 0.002).pitch).toBeGreaterThanOrEqual(-1.48);
  });

  it('flies where it looks, eases up to speed and never exceeds it', () => {
    let s = at();
    s = step(s, { forward: 1, right: 0, up: 0 }, 1 / 60, lim);
    expect(len(s.vel)).toBeGreaterThan(0);
    expect(len(s.vel)).toBeLessThan(lim.speed);
    for (let i = 0; i < 600; i++) s = step(s, { forward: 1, right: 1, up: 1 }, 1 / 60, lim);
    expect(len(s.vel)).toBeLessThanOrEqual(lim.speed + 1e-9);
    expect(s.pos[2]).toBeLessThan(0);
  });

  it('stops at once and moves at full speed at once without inertia (reduced motion)', () => {
    const s = step(at(), { forward: 1, right: 0, up: 0 }, 1 / 60, { ...lim, inertia: false });
    expect(len(s.vel)).toBeCloseTo(lim.speed);
    expect(len(step(s, { forward: 0, right: 0, up: 0 }, 1 / 60, { ...lim, inertia: false }).vel)).toBe(0);
  });

  it('stays inside the world and above the water', () => {
    let s = at({ pos: [49.9, 0.7, 0], pitch: -1.4 });
    for (let i = 0; i < 300; i++) s = step(s, { forward: 1, right: 1, up: -1 }, 1 / 60, lim);
    expect(s.pos[0]).toBeLessThanOrEqual(50);
    expect(s.pos[1]).toBeGreaterThanOrEqual(0.6);
  });

  it('caps a long frame (a background tab) so the camera does not jump', () => {
    const s = step(at(), { forward: 1, right: 0, up: 0 }, 5, { ...lim, inertia: false });
    expect(Math.abs(s.pos[2])).toBeLessThanOrEqual(lim.speed * 0.1 + 1e-9);
  });

  it('turns a camera pose (position and look-at point) into angles', () => {
    const a = poseToAngles([0, 0, 0], [3, 4, -12]);
    const f = forwardOf(a.yaw, a.pitch);
    expect(f[0]).toBeCloseTo(3 / 13);
    expect(f[1]).toBeCloseTo(4 / 13);
    expect(f[2]).toBeCloseTo(-12 / 13);
  });

  it("glides the lens too, so a project's screen fills the view as in the film", () => {
    const a = { pos: [0, 1, 0] as const, yaw: 0, pitch: 0, fov: 35 };
    const b = { pos: [0, 1, 0] as const, yaw: 0, pitch: 0, fov: 25 };
    expect(glideAt(a, b, 0).fov).toBe(35);
    expect(glideAt(a, b, 1).fov).toBe(25);
    expect(glideAt({ ...a, fov: undefined }, b, 0.5).fov).toBe(25);
  });

  it('glides between two poses along the short way round', () => {
    const a = { pos: [0, 1, 0] as const, yaw: 3.0, pitch: 0 };
    const b = { pos: [10, 1, 0] as const, yaw: -3.0, pitch: 0.2 };
    expect(glideAt(a, b, 0).pos).toEqual([0, 1, 0]);
    expect(glideAt(a, b, 1).yaw).toBeCloseTo(-3.0 + 2 * Math.PI);
    const mid = glideAt(a, b, 0.5);
    expect(Math.abs(Math.cos(mid.yaw) - Math.cos(Math.PI))).toBeLessThan(1e-9);
    expect(mid.pos[0]).toBeCloseTo(5);
  });
});
