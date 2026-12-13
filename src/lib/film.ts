// The film's cast: three acts and the nine projects they fly past, in film order
// (spec docs/superpowers/specs/2026-12-12-film-site-design.md §5.2). Shared by the home,
// its stills version and /fly.

export type ActKind = 'Build' | 'Agents' | 'Break';

export interface Act {
  numeral: 'I' | 'II' | 'III';
  title: 'Builds' | 'Agents' | 'Security';
  kind: ActKind;
  ids: readonly string[];
}

export interface FilmProject {
  id: string;
  title: string;
  line: string;
  /** The write-up page, or null while the project has no write-up yet. */
  href: string | null;
}

export interface ResolvedAct extends Act {
  projects: FilmProject[];
}

export const ACTS: readonly Act[] = [
  { numeral: 'I', title: 'Builds', kind: 'Build', ids: ['deepsight', 'jal-drishti', 'markettrace'] },
  { numeral: 'II', title: 'Agents', kind: 'Agents', ids: ['karigar', 'sonicscript', 'gallasaathi'] },
  { numeral: 'III', title: 'Security', kind: 'Break', ids: ['anchor', 'crescendo-defence', 'horizon'] },
];

// Projects without a write-up yet: only text the owner already gave; nothing invented.
// Placeholders the owner fills later (spec §1).
export const FALLBACK: Readonly<Record<string, { title: string; line: string }>> = {
  // Every film project has a write-up (2026-12-13). A project added to the film before its
  // write-up exists gets its title and one line here, so the card never invents one.
};

export function resolveActs(
  written: ReadonlyArray<{ id: string; title: string; oneLiner: string }>,
): ResolvedAct[] {
  const byId = new Map(written.map((p) => [p.id, p]));
  return ACTS.map((act) => ({
    ...act,
    projects: act.ids.map((id): FilmProject => {
      const w = byId.get(id);
      if (w) return { id, title: w.title, line: w.oneLiner, href: `/work/${id}` };
      const f = FALLBACK[id];
      if (!f) throw new Error(`No write-up and no fallback brief for "${id}"`);
      return { id, title: f.title, line: f.line, href: null };
    }),
  }));
}

/** Captions the film shows over Act III (act-local frames, 1-based, as in film/act3/meta.json). */
export const FILM_CUES: readonly { act: number; from: number; to: number; text: string }[] = [];
