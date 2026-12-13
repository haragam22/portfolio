// Pure story maths: where the scroll is in the story, how fast the autopilot scrolls, and the
// autopilot's input state machine (archive/technical-dots.md §6.1). No DOM; unit-tested.

export interface LegBox {
  id: string;
  top: number; // document px
  height: number;
}

/** Index of the leg containing document position y (the leg whose top ≤ y, clamped). */
export function legIndexAt(y: number, boxes: readonly LegBox[]): number {
  let i = 0;
  for (let k = 0; k < boxes.length; k++) if ((boxes[k]?.top ?? Infinity) <= y + 1) i = k;
  return i;
}

/** Fraction through leg i at y, in [0, 1]. */
export function localProgress(y: number, boxes: readonly LegBox[], i: number): number {
  const b = boxes[i];
  if (!b || b.height <= 0) return 0;
  return Math.min(1, Math.max(0, (y - b.top) / b.height));
}

/** Autopilot speed (px/s) so the track from the first leg to the last leg's top takes `seconds`. */
export function autopilotSpeed(boxes: readonly LegBox[], seconds: number): number {
  const first = boxes[0];
  const last = boxes[boxes.length - 1];
  if (!first || !last || seconds <= 0) return 0;
  return Math.max(0, last.top - first.top) / seconds;
}

/** Speed (px/s) inside leg i so the leg takes exactly its weight in seconds, whatever its height. */
export function legSpeed(boxes: readonly LegBox[], weights: readonly number[], i: number): number {
  const b = boxes[i];
  const w = weights[i];
  if (!b || !w || w <= 0) return 0;
  return b.height / w;
}

/** Spline parameter in [0, 1]: keyframe i sits at the middle of leg i. */
export function splineParam(y: number, boxes: readonly LegBox[]): number {
  const n = boxes.length;
  if (n < 2) return 0;
  const i = legIndexAt(y, boxes);
  const f = localProgress(y, boxes, i);
  return Math.min(1, Math.max(0, (i + f - 0.5) / (n - 1)));
}

// --- autopilot input state machine -------------------------------------------------------------

export const IDLE_RESUME_MS = 4000;

export type Mode = 'playing' | 'held' | 'paused' | 'off';
export interface Pilot {
  mode: Mode;
  idleMs: number;
}
export type PilotEvent =
  | { type: 'input' } // wheel, touch, key, pointer: pause, resume after idle
  | { type: 'tick'; dt: number }
  | { type: 'pause' } // the Pause button: stays paused
  | { type: 'play' }
  | { type: 'end' } // reached Your turn, or Skip
  | { type: 'restart' };

export function pilot(s: Pilot, e: PilotEvent): Pilot {
  switch (e.type) {
    case 'input':
      return s.mode === 'playing' || s.mode === 'held' ? { mode: 'held', idleMs: 0 } : s;
    case 'tick': {
      if (s.mode !== 'held') return s;
      const idle = s.idleMs + Math.max(0, Number.isFinite(e.dt) ? e.dt : 0);
      return idle >= IDLE_RESUME_MS ? { mode: 'playing', idleMs: 0 } : { mode: 'held', idleMs: idle };
    }
    case 'pause':
      return s.mode === 'off' ? s : { mode: 'paused', idleMs: 0 };
    case 'play':
      return s.mode === 'off' ? s : { mode: 'playing', idleMs: 0 };
    case 'end':
      return { mode: 'off', idleMs: 0 };
    case 'restart':
      return { mode: 'playing', idleMs: 0 };
    default:
      return s;
  }
}
