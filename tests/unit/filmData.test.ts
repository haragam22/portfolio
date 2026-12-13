import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import film from '../../src/data/film.json';
import { ACTS, FILM_CUES } from '../../src/lib/film';

// F2: the film's data and files, as written by film/page_data.py and film/encode.py.

const MiB = 1024 * 1024;
const pub = (p: string) => join('public', p);
const NINE = ACTS.flatMap((a) => a.ids);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('film data', () => {
  it('has three acts whose beats are the nine projects in film order', () => {
    expect(film.acts.map((a) => a.n)).toEqual([1, 2, 3]);
    expect(film.acts.flatMap((a) => a.beats.map((b) => b.id))).toEqual(NINE);
  });

  it('places every hold inside its act, after its pass begins', () => {
    for (const a of film.acts)
      for (const b of a.beats) {
        const [p0 = NaN, p1 = NaN] = b.pass;
        const [f0 = NaN, f1 = NaN] = b.focus;
        expect(p0).toBeLessThan(p1);
        expect(f0).toBeGreaterThan(p0);
        expect(f1).toBeLessThanOrEqual(a.duration);
      }
  });

  it('points at files that exist: video, tracks, posters, openers and stills at both widths', () => {
    for (const a of film.acts) {
      expect(existsSync(pub(a.src)), a.src).toBe(true);
      expect(existsSync(pub(a.tracks)), a.tracks).toBe(true);
      for (const stem of [a.poster, a.opener, ...a.beats.map((b) => b.still)])
        for (const w of [1280, 640]) expect(existsSync(pub(`${stem}-${w}.webp`)), `${stem}-${w}`).toBe(true);
    }
  });

  it('keeps each phone act within 3 MB, with a poster per act and a still per project (F3b)', () => {
    for (const a of film.acts) {
      expect(statSync(pub(`/film/phone/act${a.n}.mp4`)).size).toBeLessThanOrEqual(3 * 1e6);
      expect(statSync(pub(`/film/phone/act${a.n}-poster.webp`)).size).toBeGreaterThan(0);
      for (const b of a.beats) expect(statSync(pub(`/film/phone/${b.id}.webp`)).size).toBeGreaterThan(0);
    }
  });

  it('keeps each act video near its budget (9 MiB with keyframes every 2 frames) and every film file under 25 MiB', () => {
    for (const a of film.acts) expect(statSync(pub(a.src)).size, a.src).toBeLessThanOrEqual(9 * MiB);
    for (const f of walk('public/film')) expect(statSync(f).size, f).toBeLessThan(25 * MiB);
  });

  it('puts no narration lines over the film (owner: they read as generated)', () => {
    expect(FILM_CUES).toEqual([]);
  });

  it('tracks only the nine projects, with eight corners per quad row and four per box row', () => {
    for (const a of film.acts) {
      const t = JSON.parse(readFileSync(pub(a.tracks), 'utf8')) as {
        quads: Record<string, number[][]>;
        boxes: Record<string, number[][]>;
      };
      for (const [key, rows] of Object.entries(t.quads)) {
        expect(NINE).toContain(key.split(':')[0]);
        for (const r of rows) expect(r).toHaveLength(9);
      }
      for (const [key, rows] of Object.entries(t.boxes)) {
        expect(NINE).toContain(key.split(':')[0]);
        for (const r of rows) expect(r).toHaveLength(5);
      }
    }
  });
});
