// /work hierarchy (owner 2026-12-13): Flagship engineering, Research and advanced systems, The archive.
// Nothing is deleted; Anchor leads (the site's ML-security positioning).
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LISTED } from '../../src/data/directory';
import { TIERS, tierOf, orderInTier } from '../../src/data/tiers';

const WRITTEN = readdirSync('content/projects')
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''));
const ALL = [...WRITTEN, ...LISTED.map((p) => p.id)];

describe('project tiers', () => {
  it('has the three levels in order with their projects, Anchor first', () => {
    expect(TIERS.map((t) => t.title)).toEqual([
      'Flagship engineering',
      'Research and advanced systems',
      'The archive',
    ]);
    expect(TIERS[0]?.ids).toEqual(['anchor', 'karigar', 'sonicscript']);
    expect(TIERS[1]?.ids).toEqual(['crescendo-defence', 'horizon', 'thermal-edge', 'devlens', 'avyakt']);
  });

  it('puts every project in exactly one level and deletes none', () => {
    for (const id of ALL) expect(tierOf(id), id).toBeDefined();
    expect(tierOf('gallasaathi')).toBe('archive');
    expect(tierOf('rv-sparse')).toBe('archive');
    for (const t of TIERS.slice(0, 2)) for (const id of t.ids) expect(ALL, id).toContain(id);
  });

  it('orders a level by its list, the archive after by write-up first', () => {
    expect(orderInTier('anchor')).toBeLessThan(orderInTier('karigar'));
    expect(orderInTier('karigar')).toBeLessThan(orderInTier('sonicscript'));
    expect(orderInTier('gallasaathi')).toBe(Number.POSITIVE_INFINITY);
  });
});
