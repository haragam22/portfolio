import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACTS, FALLBACK, resolveActs } from '../../src/lib/film';
import { CREDITS } from '../../src/lib/credits';

// The film's cast: three acts, nine projects, in the order the film flies them (spec §5.2).

const WRITTEN = readdirSync('content/projects')
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''));
const NINE = [
  'deepsight',
  'jal-drishti',
  'markettrace',
  'karigar',
  'sonicscript',
  'gallasaathi',
  'anchor',
  'crescendo-defence',
  'horizon',
];
const all = NINE.filter((id) => WRITTEN.includes(id)).map((id) => ({
  id,
  title: `T ${id}`,
  oneLiner: `line ${id}`,
}));

describe('film acts', () => {
  it('lists the nine projects in film order', () => {
    expect(ACTS.flatMap((a) => a.ids)).toEqual(NINE);
    expect(ACTS.map((a) => [a.numeral, a.title, a.kind])).toEqual([
      ['I', 'Builds', 'Build'],
      ['II', 'Agents', 'Agents'],
      ['III', 'Security', 'Break'],
    ]);
  });

  it('has a fallback brief exactly for the projects without a write-up', () => {
    for (const id of NINE) expect(id in FALLBACK, id).toBe(!WRITTEN.includes(id));
  });

  it('links written projects to their write-up and leaves the rest unlinked', () => {
    const acts = resolveActs(all);
    const byId = new Map(acts.flatMap((a) => a.projects).map((p) => [p.id, p]));
    expect(byId.get('anchor')).toEqual({
      id: 'anchor',
      title: 'T anchor',
      line: 'line anchor',
      href: '/work/anchor',
    });
    expect(byId.get('deepsight')).toEqual({
      id: 'deepsight',
      title: 'T deepsight',
      line: 'line deepsight',
      href: '/work/deepsight',
    });
    expect(acts.flatMap((a) => a.projects)).toHaveLength(9);
  });

  it('refuses to invent a brief for a project that has neither a write-up nor a fallback', () => {
    expect(() => resolveActs([])).toThrow(/deepsight/);
  });
});

describe('credits', () => {
  it("lists the nine results (résumé plus the owner's 2026-12-12 additions), newest first", () => {
    expect(CREDITS.awards).toHaveLength(9);
    expect(CREDITS.awards[0]).toEqual({
      label: 'Winner',
      title: 'INNOVORTEX 4.0, Nonilion Track, IGDTUW',
      note: 'Nov 2026, Karigar',
    });
    expect(CREDITS.awards[1]?.title).toBe('The Corporate Glitch, Delhi edition, Paytm, Noida');
    expect(CREDITS.awards.at(-2)?.title).toBe('Verdict, debating competition, IIT Roorkee');
  });

  it('names the project behind each win, and no cash prize (owner, 2026-12-13)', () => {
    const note = (t: string) => CREDITS.awards.find((a) => a.title.startsWith(t))?.note;
    expect(note('Smartohack 3.0')).toBe('Mar 2026, Jal Drishti');
    expect(note('The Corporate Glitch')).toBe('Nov 2026, Anchor');
    expect(note('Hacktoberfest')).toBe('Oct 2026, Anchor');
    expect(note('Research Quest')).toBe("May 2025, PTSD and Alzheimer's wearable");
    expect(note('VisionX')).toBe('Mar 2026, Devlens');
    expect(note('SmoothSwipe')).toBe('Nov 2025, a blockchain project');
    expect(JSON.stringify(CREDITS.awards)).not.toMatch(/₹|cash|prize/i);
  });

  it('lists what the film is made with one item per line, no commas (owner, 2026-12-13)', () => {
    expect(CREDITS.madeWith).toEqual([
      'Blender',
      'Free CC0 models and skies from Poly Haven',
      "Earth imagery from NASA's Blue Marble",
      'Original adaptive score in five movements',
    ]);
    for (const line of CREDITS.madeWith) expect(line).not.toContain(',');
  });

  it('never carries a phone number or email', () => {
    expect(JSON.stringify(CREDITS)).not.toMatch(/@|\+?\d[\d\s-]{8,}/);
  });
});
