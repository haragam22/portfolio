// The 2D map's markup, as a string, from validated SpaceData. Used at build time (Astro) so the
// map paints with the HTML: no layout shift, a fast LCP, and a map even without JS or WebGL.
// Every value is a number we format or an id that passed parseSpace's id pattern; text is escaped.
import { projectPoint, type SpaceData } from '../../engine/semantic';
import { DOMAINS } from '../../lib/site';
import { regions } from './derive';

export const VIEW_PAD = 1.25;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const xy = (x: number, y: number) => [x.toFixed(4), (-y).toFixed(4)] as const;

export function map2dSvg(data: SpaceData): string {
  const parts: string[] = [];
  for (const r of regions(data)) {
    const [x, y] = xy(r.centroid[0], r.centroid[1]);
    parts.push(
      `<text x="${x}" y="${y}" class="region" text-anchor="middle">${esc(DOMAINS[r.domain])}</text>`,
    );
  }
  const c = data.projection.coords3;
  data.records.forEach((r, i) => {
    const [x, y] = xy(c[i * 3] ?? 0, c[i * 3 + 1] ?? 0);
    const rad = r.kind === 'project' ? '0.045' : '0.025';
    parts.push(
      `<circle cx="${x}" cy="${y}" r="${rad}" class="pt side-${r.side}" data-id="${esc(r.id)}"></circle>`,
    );
  });
  for (const f of data.lab.fixtures) {
    const p = projectPoint(f.vector, data.projection);
    const [x, y] = xy(p[0], p[1]);
    parts.push(
      `<circle cx="${x}" cy="${y}" r="0.03" class="fixture prov-${f.provenance}" data-id="${esc(f.id)}" hidden></circle>`,
    );
  }
  parts.push('<circle r="0.05" class="query" cx="0" cy="0"></circle>');
  const label = `Map of ${data.ids.length} pieces of work, placed by meaning. The ranked list is the accessible version.`;
  return `<svg viewBox="${-VIEW_PAD} ${-VIEW_PAD} ${VIEW_PAD * 2} ${VIEW_PAD * 2}" class="map2d" role="img" aria-label="${esc(label)}">${parts.join('')}</svg>`;
}
