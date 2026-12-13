// Phase 7: story progress maths and the autopilot's input state machine.
import { describe, expect, it } from 'vitest';
import {
  IDLE_RESUME_MS,
  autopilotSpeed,
  legIndexAt,
  legSpeed,
  localProgress,
  pilot,
  splineParam,
  type LegBox,
  type Pilot,
} from '../../src/features/story/progress';
import { space } from './spaceData';

const boxes: LegBox[] = [
  { id: 'a', top: 0, height: 800 },
  { id: 'b', top: 800, height: 400 },
  { id: 'c', top: 1200, height: 600 },
];

describe('progress', () => {
  it('finds the leg at a scroll position', () => {
    expect(legIndexAt(0, boxes)).toBe(0);
    expect(legIndexAt(798, boxes)).toBe(0);
    expect(legIndexAt(800, boxes)).toBe(1);
    expect(legIndexAt(799.5, boxes)).toBe(1); // within 1px counts as arrived
    expect(legIndexAt(5000, boxes)).toBe(2);
    expect(legIndexAt(-50, boxes)).toBe(0);
  });
  it('local progress is clamped to [0, 1]', () => {
    expect(localProgress(1000, boxes, 1)).toBe(0.5);
    expect(localProgress(100, boxes, 1)).toBe(0);
    expect(localProgress(9999, boxes, 1)).toBe(1);
    expect(localProgress(0, [{ id: 'x', top: 0, height: 0 }], 0)).toBe(0);
  });
  it('each leg lasts exactly its weight in seconds, whatever its height', () => {
    const w = [8, 5, 6];
    boxes.forEach((b, i) => expect(b.height / legSpeed(boxes, w, i)).toBeCloseTo(w[i] ?? 0, 10));
    expect(legSpeed(boxes, [0, 0, 0], 0)).toBe(0);
    expect(autopilotSpeed(boxes, 12)).toBe(100);
    expect(autopilotSpeed([], 10)).toBe(0);
  });
  it('the spline parameter is monotonic and keyframes sit mid-leg', () => {
    let prev = -1;
    for (let y = 0; y <= 1800; y += 10) {
      const s = splineParam(y, boxes);
      expect(s).toBeGreaterThanOrEqual(prev);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
      prev = s;
    }
    expect(splineParam(1000, boxes)).toBeCloseTo(0.5, 10); // middle of leg 1 of 0..2
  });
  it('the story legs sum to 92 s before Your turn', () => {
    const data = space();
    const legs = data.story.legs;
    expect(legs.slice(0, -1).reduce((s, l) => s + l.weight, 0)).toBe(92);
    expect(data.story.totalSeconds).toBe(92);
    expect(legs.map((l) => l.id).at(-1)).toBe('your-turn');
  });
});

describe('autopilot input state machine', () => {
  const playing: Pilot = { mode: 'playing', idleMs: 0 };
  it('input holds it, and it resumes after ~4 s idle', () => {
    let s = pilot(playing, { type: 'input' });
    expect(s.mode).toBe('held');
    s = pilot(s, { type: 'tick', dt: IDLE_RESUME_MS - 1 });
    expect(s.mode).toBe('held');
    s = pilot(s, { type: 'input' }); // more input restarts the idle timer
    s = pilot(s, { type: 'tick', dt: IDLE_RESUME_MS - 1 });
    expect(s.mode).toBe('held');
    s = pilot(s, { type: 'tick', dt: 1 });
    expect(s.mode).toBe('playing');
  });
  it('Pause stays paused through input and idle; Play resumes', () => {
    let s = pilot(playing, { type: 'pause' });
    s = pilot(s, { type: 'input' });
    s = pilot(s, { type: 'tick', dt: 60_000 });
    expect(s.mode).toBe('paused');
    expect(pilot(s, { type: 'play' }).mode).toBe('playing');
  });
  it('end (Your turn or Skip) is final until restart', () => {
    let s = pilot(playing, { type: 'end' });
    for (const e of [
      { type: 'input' },
      { type: 'play' },
      { type: 'pause' },
      { type: 'tick', dt: 9e9 },
    ] as const) {
      s = pilot(s, e);
      expect(s.mode).toBe('off');
    }
    expect(pilot(s, { type: 'restart' }).mode).toBe('playing');
  });
  it('ignores bad tick values', () => {
    const s = pilot({ mode: 'held', idleMs: 0 }, { type: 'tick', dt: Number.NaN });
    expect(s).toEqual({ mode: 'held', idleMs: 0 });
  });
});
