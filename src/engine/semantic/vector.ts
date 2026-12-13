// Small float64 vector helpers. Mirrors ml/avyakt_ml/linalg.py.

export const EPS = 1e-12;

export function dot(a: ArrayLike<number>, b: ArrayLike<number>, bOffset = 0): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] ?? 0) * (b[bOffset + i] ?? 0);
  return s;
}

export function norm(a: ArrayLike<number>): number {
  return Math.sqrt(dot(a, a));
}

/** Unit-length copy, or null for a zero or non-finite vector. */
export function normalize(a: ArrayLike<number>): Float64Array | null {
  const n = norm(a);
  if (!Number.isFinite(n) || n < EPS) return null;
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = (a[i] ?? 0) / n;
  return out;
}

/** Clamp to [-1, 1]; NaN and non-numbers become 0. */
export function clampUnit(x: number): number {
  if (typeof x !== 'number' || Number.isNaN(x)) return 0;
  return Math.min(1, Math.max(-1, x));
}
