import { getCollection, type CollectionEntry } from 'astro:content';

// Order on the Work page: Build first, then Break (idea.md §2).
const ORDER = [
  'karigar',
  'gallasaathi',
  'sonicscript',
  'deepsight',
  'jal-drishti',
  'markettrace',
  'crescendo-defence',
  'horizon',
  'anchor',
  'avyakt',
];

export type ProjectEntry = CollectionEntry<'projects'>;

export async function getProjects(): Promise<ProjectEntry[]> {
  const all = await getCollection('projects', (p) => !p.data.draft);
  const rank = (id: string) => {
    const i = ORDER.indexOf(id);
    return i < 0 ? ORDER.length : i;
  };
  return all.sort((a, b) => rank(a.data.id) - rank(b.data.id) || a.data.title.localeCompare(b.data.title));
}
