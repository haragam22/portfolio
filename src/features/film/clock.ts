/** The film's global clock: three acts laid end to end, each overlapping the next by the crossfade. */
export interface Clock {
  starts: number[];
  durations: number[];
  xf: number;
  total: number;
}

export interface Frame {
  /** 1-based act number. */
  act: number;
  /** Seconds into that act's video. */
  local: number;
  /** Inside a crossfade: the incoming act and how far the fade is (0..1). */
  next?: { act: number; local: number; mix: number };
}

export function buildClock(durations: number[], xf: number): Clock {
  const starts: number[] = [];
  let s = 0;
  for (const d of durations) {
    starts.push(Math.round(s * 1e6) / 1e6);
    s += d - xf;
  }
  const last = durations.length - 1;
  return { starts, durations, xf, total: (starts[last] ?? 0) + (durations[last] ?? 0) };
}

export function frameAt(c: Clock, t: number): Frame {
  const n = c.starts.length;
  const time = Math.min(Math.max(t, 0), c.total);
  let i = 0;
  const start = (k: number) => c.starts[k] ?? 0;
  const dur = (k: number) => c.durations[k] ?? 0;
  while (i < n - 1 && time >= start(i) + dur(i)) i++;
  const local = Math.min(time - start(i), dur(i));
  const ns = c.starts[i + 1];
  if (ns !== undefined && time >= ns) {
    const nl = time - ns;
    return { act: i + 1, local, next: { act: i + 2, local: nl, mix: Math.min(1, nl / c.xf) } };
  }
  return { act: i + 1, local };
}
