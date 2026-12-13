/** Scroll units ↔ film time. Holds take longer to scroll past than passes, passes longer than travel. */
import type { GlobalBeat } from './beats';

export const INTRO = 3.2;
export const OUTRO = 3;
export const W_FOCUS = 3.2;
export const W_PASS = 1.5;
export const W_CRED = 2.2;
const STEP = 0.05;

export interface ScrollTable {
  /** [units, seconds], non-decreasing in both. */
  rows: [number, number][];
  units: number;
}

function rate(beats: GlobalBeat[], t: number, credits0: number): number {
  if (t >= credits0) return W_CRED;
  for (const b of beats) {
    if (t >= b.focus[0] - 0.3 && t < b.focus[1] + 0.3) return W_FOCUS;
    if (t >= b.pass[0] && t < b.pass[1]) return W_PASS;
  }
  return 1;
}

export function buildTable(beats: GlobalBeat[], total: number, credits0: number): ScrollTable {
  const rows: [number, number][] = [
    [0, 0],
    [INTRO, 0],
  ];
  let u = INTRO;
  for (let t = 0; t < total; t += STEP) {
    const dt = Math.min(STEP, total - t);
    u += rate(beats, t, credits0) * dt;
    rows.push([u, Math.min(total, t + dt)]);
  }
  u += OUTRO;
  rows.push([u, total]);
  return { rows, units: u };
}

const ZERO: [number, number] = [0, 0];

function lerp(a: [number, number], b: [number, number], x: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0;
  return b[from] > a[from] ? a[to] + ((b[to] - a[to]) * (x - a[from])) / (b[from] - a[from]) : a[to];
}

/** Film time at a scroll position. */
export function timeAt(tb: ScrollTable, u: number): number {
  const r = (i: number) => tb.rows[i] ?? ZERO;
  let lo = 0;
  let hi = tb.rows.length - 1;
  if (u <= 0) return 0;
  if (u >= r(hi)[0]) return r(hi)[1];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (r(m)[0] <= u) lo = m;
    else hi = m;
  }
  return lerp(r(lo), r(hi), u, 0);
}

/** Scroll position at which film time t is shown (after the intro). */
export function unitAt(tb: ScrollTable, t: number): number {
  const r = (i: number) => tb.rows[i] ?? ZERO;
  let lo = 1;
  let hi = tb.rows.length - 1;
  if (t <= 0) return INTRO;
  if (t >= r(hi)[1]) return r(hi - 1)[0];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (r(m)[1] < t) lo = m;
    else hi = m;
  }
  return lerp(r(lo), r(hi), t, 1);
}
