/** The nine project beats on the film's global clock. */
import type { Clock } from './clock';

export interface GlobalBeat {
  id: string;
  /** 1-based act. */
  act: number;
  pass: [number, number];
  focus: [number, number];
}

interface FilmLike {
  acts: { beats: { id: string; pass: number[]; focus: number[] }[] }[];
}

const PUSH = 0.5;

export function globalBeats(film: FilmLike, clock: Clock): GlobalBeat[] {
  return film.acts.flatMap((a, k) => {
    const s = clock.starts[k] ?? 0;
    return a.beats.map((b) => ({
      id: b.id,
      act: k + 1,
      pass: [(b.pass[0] ?? 0) + s, (b.pass[1] ?? 0) + s] as [number, number],
      focus: [(b.focus[0] ?? 0) + s, (b.focus[1] ?? 0) + s] as [number, number],
    }));
  });
}

export function activeBeat(beats: GlobalBeat[], t: number): GlobalBeat | null {
  let active: GlobalBeat | null = null;
  for (const b of beats) if (t >= b.pass[0] && t < b.focus[1] + 0.4) active = b;
  return active;
}

/** Where a resting scroll should settle: the middle of the hold it rests in (never one it is approaching). */
export function snapTarget(beats: GlobalBeat[], t: number): number | null {
  for (const b of beats) {
    const mid = (b.focus[0] + b.focus[1]) / 2;
    if (t >= b.focus[0] - 0.25 && t <= b.focus[1] + 0.25 && Math.abs(t - mid) > 0.15) return mid;
  }
  return null;
}

const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** How far the frame is pushed in for this beat's hold (0..1). */
export function focusAmount(b: GlobalBeat, t: number): number {
  if (t < b.focus[0]) return smooth((t - (b.focus[0] - PUSH)) / PUSH);
  if (t <= b.focus[1]) return 1;
  return smooth(1 - (t - b.focus[1]) / PUSH);
}
