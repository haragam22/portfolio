import { getCollection } from 'astro:content';
export async function notes() {
  return (await getCollection('articles', (p) => !p.data.draft)).sort((a, b) =>
    (b.data.published ?? '').localeCompare(a.data.published ?? ''),
  );
}
