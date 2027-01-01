import type { APIRoute } from 'astro';
import { notes } from '../lib/articles';
import { WRITING } from '../lib/writing';
import { getProjects } from '../lib/projects';
import { profile, recordFor } from '../lib/discovery';
export const GET: APIRoute = async ({ site }) => {
  const p = profile(site ?? new URL('https://www.haragam.dev'));
  const lines = ['# ' + p.name, '', '> ' + p.focus + ' · ' + p.career, '', '## Portfolio'];
  const add = (title: string, path: string) =>
    lines.push('- [' + title + '](' + new URL(path, site).href + ')');
  add('Home', '/');
  add('About', '/about');
  add('Résumé', p.resume);
  add('Contact', p.contact);
  add('GitHub', p.github);
  add('LinkedIn', p.linkedin);
  add('Public profile', '/profile.json');
  add('Project data', '/projects.json');
  lines.push('', '## Projects');
  add('Project index', '/work');
  for (const { data } of await getProjects()) {
    const r = recordFor(data, site ?? new URL('https://www.haragam.dev'));
    add(r.title, r.url);
  }
  lines.push('', '## Writing');
  for (const n of await notes()) add(n.data.title, '/writing/' + n.id);
  for (const a of WRITING) add(a.title, a.href);
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
