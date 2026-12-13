/** Per-frame tracks ([t, ...values]): linear between neighbouring frames, null across gaps. */
const FRAME = 1 / 24;
const NONE: readonly number[] = [];
const t0 = (r: readonly number[]) => r[0] ?? NaN;

export function sample(rows: readonly (readonly number[])[] | undefined, t: number): number[] | null {
  if (!rows || rows.length === 0) return null;
  const row = (i: number) => rows[i] ?? NONE;
  let lo = 0;
  let hi = rows.length - 1;
  if (t < t0(row(0)) - FRAME / 2 || t > t0(row(hi)) + FRAME / 2) return null;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (t0(row(m)) <= t) lo = m;
    else hi = m;
  }
  const a = row(lo);
  const b = row(hi);
  if (t0(b) - t0(a) > 2.5 * FRAME || t <= t0(a) || a === b) {
    const r = Math.abs(t0(a) - t) <= Math.abs(t0(b) - t) ? a : b;
    return Math.abs(t0(r) - t) <= FRAME ? r.slice(1) : null;
  }
  if (t >= t0(b)) return b.slice(1);
  const k = (t - t0(a)) / (t0(b) - t0(a));
  return a.slice(1).map((v, i) => v + ((b[i + 1] ?? v) - v) * k);
}
