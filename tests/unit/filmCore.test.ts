import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import film from '../../src/data/film.json';
import { globalBeats, activeBeat, snapTarget, focusAmount } from '../../src/features/film/beats';
import { easeToward, frameTime, sameFrame } from '../../src/features/film/smooth';
import { buildClock, frameAt } from '../../src/features/film/clock';
import { frameRect, overlaps, placeCard, type Box } from '../../src/features/film/layout';
import { buildTable, timeAt, unitAt, INTRO } from '../../src/features/film/table';
import { sample } from '../../src/features/film/track';

const clock = buildClock(
  film.acts.map((a) => a.duration),
  film.xf,
);
const beats = globalBeats(film, clock);

/** Index into an array, failing the test when the item is missing. */
function at<T>(a: readonly T[] | null | undefined, i: number): T {
  const v = a?.[i];
  if (v === undefined) throw new Error(`missing item ${i}`);
  return v;
}

describe('clock: three acts overlapped by the crossfade', () => {
  it('starts each act xf before the previous one ends', () => {
    const c = buildClock([29.75, 29.75, 38.083], 0.5);
    expect(c.starts).toEqual([0, 29.25, 58.5]);
    expect(c.total).toBeCloseTo(96.583, 3);
  });

  it('reports both acts and the mix inside an overlap', () => {
    const c = buildClock([29.75, 29.75, 38.083], 0.5);
    const f = frameAt(c, 29.5);
    expect(f.act).toBe(1);
    expect(f.local).toBeCloseTo(29.5, 6);
    expect(f.next?.act).toBe(2);
    expect(f.next?.local).toBeCloseTo(0.25, 6);
    expect(f.next?.mix).toBeCloseTo(0.5, 6);
  });

  it('has no next outside an overlap and clamps to the film', () => {
    const c = buildClock([29.75, 29.75, 38.083], 0.5);
    expect(frameAt(c, 40)).toEqual({ act: 2, local: 40 - 29.25 });
    expect(frameAt(c, -3)).toEqual({ act: 1, local: 0 });
    expect(frameAt(c, 999).act).toBe(3);
    expect(frameAt(c, 999).local).toBeCloseTo(38.083, 3);
  });
});

describe('scroll table', () => {
  const t = buildTable(beats, clock.total, clock.total - 10);

  it('is monotonic in both columns and starts with the intro dwell', () => {
    expect(t.rows[0]).toEqual([0, 0]);
    expect(t.rows[1]).toEqual([INTRO, 0]);
    for (let i = 1; i < t.rows.length; i++) {
      expect(at(t.rows, i)[0]).toBeGreaterThanOrEqual(at(t.rows, i - 1)[0]);
      expect(at(t.rows, i)[1]).toBeGreaterThanOrEqual(at(t.rows, i - 1)[1]);
    }
    expect(timeAt(t, t.units)).toBeCloseTo(clock.total, 3);
  });

  it('round-trips film time through scroll units', () => {
    let seed = 7;
    for (let i = 0; i < 200; i++) {
      seed = (seed * 16807) % 2147483647;
      const time = (seed / 2147483647) * clock.total;
      expect(Math.abs(timeAt(t, unitAt(t, time)) - time)).toBeLessThan(0.05);
    }
  });

  it('makes a second of a hold cost 3.2 units and a plain second 1', () => {
    const b = at(beats, 0);
    const mid = (b.focus[0] + b.focus[1]) / 2;
    expect(unitAt(t, mid + 0.5) - unitAt(t, mid - 0.5)).toBeCloseTo(3.2, 1);
    expect(unitAt(t, 1.5) - unitAt(t, 0.5)).toBeCloseTo(1, 1);
  });
});

describe('track sampling', () => {
  const F = 1 / 24;
  const rows = [
    [0, 0, 10],
    [F, 1, 20],
    [2 * F, 2, 30],
    [10 * F, 9, 90],
  ];

  it('returns the exact row on a frame and interpolates between neighbours', () => {
    expect(sample(rows, F)).toEqual([1, 20]);
    const m = sample(rows, F * 1.5) ?? [];
    expect(m[0]).toBeCloseTo(1.5, 6);
    expect(m[1]).toBeCloseTo(25, 6);
  });

  it('does not bridge a gap of more than 2.5 frames, but holds the nearest within a frame', () => {
    expect(sample(rows, 6 * F)).toBeNull();
    expect(sample(rows, 2.6 * F)).toEqual([2, 30]);
    expect(sample(rows, 9.5 * F)).toEqual([9, 90]);
  });

  it('is null outside the track or without one', () => {
    expect(sample(rows, -F)).toBeNull();
    expect(sample(rows, 12 * F)).toBeNull();
    expect(sample(undefined, 0)).toBeNull();
    expect(sample([], 0)).toBeNull();
  });
});

describe('beats', () => {
  it('are the nine projects on the global clock', () => {
    expect(beats.map((b) => b.id)).toEqual(film.acts.flatMap((a) => a.beats.map((b) => b.id)));
    const b = at(beats, 3);
    expect(b.act).toBe(2);
    expect(b.focus[0]).toBeCloseTo(at(at(at(film.acts, 1).beats, 0).focus, 0) + at(clock.starts, 1), 6);
  });

  it('are active from the pass until 0.4 s after the hold', () => {
    const b = at(beats, 0);
    expect(activeBeat(beats, b.pass[0] - 0.01)?.id).not.toBe(b.id);
    expect(activeBeat(beats, b.pass[0])?.id).toBe(b.id);
    expect(activeBeat(beats, b.focus[1] + 0.39)?.id).toBe(b.id);
    expect(activeBeat(beats, b.focus[1] + 0.41)?.id).not.toBe(b.id);
  });

  it('snap to the middle of a hold only from inside it, never while approaching it', () => {
    const b = at(beats, 4);
    const mid = (b.focus[0] + b.focus[1]) / 2;
    expect(snapTarget(beats, b.focus[0] + 0.05)).toBeCloseTo(mid, 6);
    expect(snapTarget(beats, b.focus[0] - 0.2)).toBeCloseTo(mid, 6);
    expect(snapTarget(beats, b.focus[0] - 0.5)).toBeNull();
    expect(snapTarget(beats, mid + 0.1)).toBeNull();
    const prev = at(beats, 3);
    expect(b.focus[0] - prev.focus[1]).toBeGreaterThan(1.2);
    expect(snapTarget(beats, (prev.focus[1] + b.focus[0]) / 2)).toBeNull();
  });

  it('push in over 0.5 s before a hold and out over 0.5 s after it', () => {
    const b = at(beats, 0);
    expect(focusAmount(b, b.focus[0] - 0.6)).toBe(0);
    expect(focusAmount(b, b.focus[0] - 0.25)).toBeCloseTo(0.5, 6);
    expect(focusAmount(b, b.focus[0])).toBe(1);
    expect(focusAmount(b, b.focus[1])).toBe(1);
    expect(focusAmount(b, b.focus[1] + 0.6)).toBe(0);
  });
});

describe('smoothing', () => {
  it('eases toward the scroll at the same speed whatever the frame rate', () => {
    let a = 0;
    for (let i = 0; i < 2; i++) a = easeToward(a, 10, 1 / 60);
    const b = easeToward(0, 10, 1 / 30);
    expect(a).toBeCloseTo(b, 6);
    expect(easeToward(0, 10, 1 / 60)).toBeGreaterThan(2);
  });

  it('lands exactly once close, and never overshoots', () => {
    expect(easeToward(5, 5.005, 1 / 60)).toBe(5.005);
    expect(easeToward(0, 10, 10)).toBe(10);
    expect(easeToward(10, 0, 1 / 60)).toBeGreaterThan(0);
  });

  it('treats any time inside one frame as that frame (engines report seeks differently)', () => {
    expect(sameFrame(240.5 / 24, 240.49 / 24, 24)).toBe(true);
    expect(sameFrame(240.5 / 24, 240.02 / 24, 24)).toBe(true);
    expect(sameFrame(240.5 / 24, 241.5 / 24, 24)).toBe(false);
  });

  it('seeks to the middle of a whole frame', () => {
    expect(frameTime(0, 24)).toBeCloseTo(0.5 / 24, 9);
    expect(frameTime(10.01, 24)).toBeCloseTo((240 + 0.5) / 24, 9);
    expect(frameTime(10.03, 24)).toBeCloseTo((240 + 0.5) / 24, 9);
    expect(frameTime(10.05, 24)).toBeCloseTo((241 + 0.5) / 24, 9);
  });
});

describe('layout: the brief card never covers the screen', () => {
  it('frames the band and pushes it in against the left edge', () => {
    expect(frameRect(1440, 810, 0)).toEqual({
      left: 0,
      top: (810 - 1440 / 2.39) / 2,
      width: 1440,
      height: 1440 / 2.39,
    });
    const p = frameRect(1440, 810, 1);
    expect(p.left).toBe(0);
    expect(p.width).toBeCloseTo(1080, 6);
    expect(p.top + p.height / 2).toBeCloseTo(405, 6);
    const tall = frameRect(3440, 1000, 0);
    expect(tall.height).toBe(1000);
    expect(tall.left).toBeCloseTo((3440 - 2390) / 2, 6);
  });

  it('detects overlap', () => {
    const a: Box = { x0: 0, y0: 0, x1: 10, y1: 10 };
    expect(overlaps(a, { x0: 5, y0: 5, x1: 20, y1: 20 })).toBe(true);
    expect(overlaps(a, { x0: 10, y0: 0, x1: 20, y1: 10 })).toBe(false);
  });

  const views: [number, number][] = [
    [1024, 640],
    [1440, 810],
    [1920, 1080],
    [2560, 1080],
    [3440, 1440],
  ];
  for (const [vw, vh] of views)
    it(`keeps the card clear of all nine screens at ${vw}x${vh}`, () => {
      const base = frameRect(vw, vh, 0);
      const fr = frameRect(vw, vh, 1);
      const card = { w: Math.min(352, vw * 0.28), h: 220 };
      film.acts.forEach((a, k) => {
        const tracks = JSON.parse(readFileSync(`public${a.tracks}`, 'utf8')) as {
          quads: Record<string, number[][]>;
        };
        for (const b of a.beats) {
          const mid = (at(b.focus, 0) + at(b.focus, 1)) / 2;
          const q = sample(tracks.quads[`${b.id}:screen`], mid);
          expect(q, `${b.id} quad`).not.toBeNull();
          const xs = [0, 2, 4, 6].map((i) => fr.left + at(q, i) * fr.width);
          const ys = [1, 3, 5, 7].map((i) => fr.top + at(q, i) * fr.height);
          const screen = {
            x0: Math.min(...xs),
            y0: Math.min(...ys),
            x1: Math.max(...xs),
            y1: Math.max(...ys),
          };
          const view = { w: vw, bandTop: base.top, bandBot: base.top + base.height };
          const p = placeCard(screen, card, view);
          const box = { x0: p.left, y0: p.top, x1: p.left + card.w, y1: p.top + card.h };
          expect(overlaps(box, screen), `${b.id} act ${k + 1}`).toBe(false);
          expect(box.y0).toBeGreaterThanOrEqual(view.bandTop);
          expect(box.y1).toBeLessThanOrEqual(view.bandBot);
          expect(box.x0).toBeGreaterThanOrEqual(16);
          expect(box.x1).toBeLessThanOrEqual(vw - 16);
        }
      });
    });
});
