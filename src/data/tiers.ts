// /work hierarchy (owner 2026-12-13): three levels so a recruiter sees the strongest work first.
// Nothing is deleted: a project not named in the first two levels is in the archive. Anchor leads,
// matching the site's ML-security positioning.

export type TierId = 'flagship' | 'research' | 'archive';

export interface Tier {
  id: TierId;
  title: string;
  line: string;
  /** Named projects, in order. The archive names none: it takes everything else. */
  ids: string[];
}

export const TIERS: Tier[] = [
  {
    id: 'flagship',
    title: 'Flagship engineering',
    line: 'The projects that show what I build.',
    ids: ['anchor', 'karigar', 'sonicscript'],
  },
  {
    id: 'research',
    title: 'Research and advanced systems',
    line: 'Technical and research depth.',
    ids: ['crescendo-defence', 'horizon', 'thermal-edge', 'devlens', 'avyakt'],
  },
  {
    id: 'archive',
    title: 'The archive',
    line: 'Every other project, experiment and hackathon build.',
    ids: [],
  },
];

export function tierOf(id: string): TierId {
  return TIERS.find((t) => t.ids.includes(id))?.id ?? 'archive';
}

/** Position inside a named level; archive projects keep the page's own order (Infinity, stable sort). */
export function orderInTier(id: string): number {
  for (const t of TIERS) {
    const i = t.ids.indexOf(id);
    if (i >= 0) return i;
  }
  return Number.POSITIVE_INFINITY;
}
