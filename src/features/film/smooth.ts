/** How the film follows the scroll: frame-rate-independent easing and whole-frame seeks. */

/** Time constant of the catch-up (s): about a quarter of the gap closes per 60 Hz frame. */
const TAU = 0.058;
const LAND = 0.01;

export function easeToward(head: number, want: number, dt: number): number {
  const next = head + (want - head) * (1 - Math.exp(-Math.max(0, dt) / TAU));
  return Math.abs(want - next) < LAND ? want : next;
}

/** The middle of the frame showing at t: a seek there decodes exactly that frame, once. */
export function frameTime(t: number, fps: number): number {
  return (Math.floor(Math.max(0, t) * fps + 1e-6) + 0.5) / fps;
}

/** Whether two times show the same frame: compare frames, not seconds, since a seek may land a hair off. */
export function sameFrame(a: number, b: number, fps: number): boolean {
  return Math.floor(a * fps + 1e-6) === Math.floor(b * fps + 1e-6);
}
