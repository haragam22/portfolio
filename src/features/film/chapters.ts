/**
 * The phone film's chapters (spec §5.7, F3b): the film is played, not scrubbed. Each step plays
 * forward to the next stop (an act's opening, a project's hold, the end) and holds there; going back
 * cuts straight to the earlier stop.
 */
import film from '../../data/film.json';

const DURATIONS = film.acts.map((a) => a.duration);

export interface Stop {
  id: string;
  act: number;
  /** Seconds into that act's video. */
  local: number;
  kind: 'opener' | 'hold' | 'end';
}
export interface Leg {
  act: number;
  from: number;
  to: number;
}
interface FilmLike {
  acts: { n: number; duration: number; beats: { id: string; focus: number[] }[] }[];
}

export function buildStops(film: FilmLike): Stop[] {
  const out: Stop[] = [];
  for (const a of film.acts) {
    out.push({ id: `act-${a.n}`, act: a.n, local: 0, kind: 'opener' });
    for (const b of a.beats) {
      const [f0 = 0, f1 = f0] = b.focus;
      out.push({ id: b.id, act: a.n, local: (f0 + f1) / 2, kind: 'hold' });
    }
  }
  const last = film.acts.at(-1);
  if (last) out.push({ id: 'end', act: last.n, local: last.duration, kind: 'end' });
  return out;
}

/** The video legs that take the picture from where it is to `to`: forward plays, backward cuts. */
export function planMove(
  at: { act: number; local: number },
  to: Stop,
  durations: number[] = DURATIONS,
): Leg[] {
  if (to.act < at.act || (to.act === at.act && to.local < at.local))
    return [{ act: to.act, from: to.local, to: to.local }];
  if (to.act === at.act) return [{ act: at.act, from: at.local, to: to.local }];
  const legs: Leg[] = [{ act: at.act, from: at.local, to: durations[at.act - 1] ?? at.local }];
  for (let n = at.act + 1; n < to.act; n++) legs.push({ act: n, from: 0, to: durations[n - 1] ?? 0 });
  legs.push({ act: to.act, from: 0, to: to.local });
  return legs;
}
