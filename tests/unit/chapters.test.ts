import { describe, expect, it } from 'vitest';
import film from '../../src/data/film.json';
import { buildStops, planMove } from '../../src/features/film/chapters';

const stops = buildStops(film);
const stop = (id: string) => {
  const s = stops.find((x) => x.id === id);
  if (!s) throw new Error(id);
  return s;
};

describe('phone chapters', () => {
  it('stops at each act opening, each project hold and the end, in film order', () => {
    expect(stops).toHaveLength(3 + 9 + 1);
    expect(stops.map((s) => s.id)).toEqual([
      'act-1',
      'deepsight',
      'jal-drishti',
      'markettrace',
      'act-2',
      'karigar',
      'sonicscript',
      'gallasaathi',
      'act-3',
      'anchor',
      'crescendo-defence',
      'horizon',
      'end',
    ]);
    expect(stop('act-2')).toMatchObject({ act: 2, local: 0, kind: 'opener' });
    expect(stop('deepsight')).toMatchObject({ act: 1, kind: 'hold' });
    expect(stop('deepsight').local).toBeCloseTo((8.458 + 9.958) / 2);
    expect(stop('end')).toMatchObject({ act: 3, local: 38.083, kind: 'end' });
  });

  it('plays forward inside one act in one leg', () => {
    expect(planMove({ act: 1, local: 0 }, stop('deepsight'))).toEqual([
      { act: 1, from: 0, to: stop('deepsight').local },
    ]);
  });

  it('plays to the end of the act, then the next act from its start', () => {
    const legs = planMove({ act: 1, local: stop('markettrace').local }, stop('karigar'));
    expect(legs).toEqual([
      { act: 1, from: stop('markettrace').local, to: 29.75 },
      { act: 2, from: 0, to: stop('karigar').local },
    ]);
  });

  it('plays whole acts in between when the jump is two acts ahead', () => {
    const legs = planMove({ act: 1, local: 0 }, stop('anchor'));
    expect(legs.map((l) => l.act)).toEqual([1, 2, 3]);
    expect(legs[1]).toEqual({ act: 2, from: 0, to: 29.75 });
  });

  it('cuts straight back when going backwards (no reverse playback)', () => {
    expect(planMove({ act: 3, local: 20 }, stop('karigar'))).toEqual([
      { act: 2, from: stop('karigar').local, to: stop('karigar').local },
    ]);
  });
});
