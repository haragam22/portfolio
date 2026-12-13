// Pad steering (archive/technical-dots.md §4.3). Mirrors steering.steer.
import type { SpaceData } from './types';
import { clampUnit, normalize } from './vector';

/**
 * q = normalize(q0 + s1·a·v_research + s2·b·v_security), (a, b) clamped to [-1, 1].
 * A disabled axis contributes nothing. If the sum is degenerate (zero length), q0 is returned
 * normalised, so the pad can never produce NaN rankings.
 */
export function steer(
  q0: ArrayLike<number>,
  pad: readonly [number, number],
  axes: SpaceData['axes'],
): Float64Array {
  const a = clampUnit(pad[0]);
  const b = clampUnit(pad[1]);
  const r = axes.research;
  const s = axes.security;
  const ka = r.enabled ? r.strength * a : 0;
  const kb = s.enabled ? s.strength * b : 0;
  const q = new Float64Array(q0.length);
  for (let i = 0; i < q.length; i++) q[i] = (q0[i] ?? 0) + ka * (r.vector[i] ?? 0) + kb * (s.vector[i] ?? 0);
  return normalize(q) ?? normalize(q0) ?? q;
}
