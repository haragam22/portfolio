import type { APIRoute } from 'astro';
import { notes } from '../lib/articles';
import { getProjects } from '../lib/projects';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://www.haragam.dev');
  const projects = await getProjects();
  const paths = [
    '/',
    '/work',
    '/about',
    '/resume',
    '/work-with-me',
    '/fly',
    ...(await notes()).map((n) => '/writing/' + n.id),
    ...projects.map((p) => `/work/${p.data.id}`),
  ];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
