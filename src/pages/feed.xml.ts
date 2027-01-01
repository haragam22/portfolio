import type { APIRoute } from 'astro';
import { notes } from '../lib/articles';
import { WRITING } from '../lib/writing';
import { OWNER } from '../lib/site';
const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const GET: APIRoute = async ({ site }) => {
  const items = [
    ...(await notes()).map((n) => ({ ...n.data, href: new URL('/writing/' + n.id, site).href })),
    ...WRITING,
  ];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${OWNER}</title><link>${site}about#writing</link><description>Engineering articles</description>${items.map((i) => `<item><title>${xml(i.title)}</title><link>${xml(i.href)}</link><guid>${xml(i.href)}</guid><description>${xml(i.summary)}</description></item>`).join('')}</channel></rss>`,
    { headers: { 'Content-Type': 'application/rss+xml' } },
  );
};
