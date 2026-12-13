// /work lists every project in docs/content.md (owner 2026-12-13), each with a short line and a
// GitHub link on the owner's account. Excluded repos never appear.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LISTED } from '../../src/data/directory';
import { DOMAIN_IDS } from '../../src/lib/site';

const written = readdirSync('content/projects').map((f) => f.replace(/\.md$/, ''));

describe('project directory', () => {
  it('lists every featured and supporting project from content.md', () => {
    const titles = LISTED.map((p) => p.title);
    for (const t of [
      'DropDrive',
      'PromotionGuard',
      'APIBlueprint Pro',
      'Devlens',
      'DebateMind',
      'DriveGPT',
      'Carbon Impact',
      'Thermal edge enhancement',
      'ClauseCraft AI',
      'JOLLY LLB',
      'NetArchitect',
      'ISRO HelpBot',
      'Ghost Data deletion audit',
      'Binance testnet bot',
      'RV-Sparse',
    ])
      expect(titles).toContain(t);
  });
  it("every entry: unique id, not also a write-up, valid side and domain, a short line, the owner's GitHub", () => {
    const ids = LISTED.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of LISTED) {
      expect(written).not.toContain(p.id);
      expect(['build', 'break']).toContain(p.side);
      expect(DOMAIN_IDS).toContain(p.domain);
      expect(p.oneLiner.length, p.id).toBeGreaterThan(20);
      expect(p.oneLiner.length, p.id).toBeLessThanOrEqual(170);
      expect(p.github).toMatch(/^https:\/\/github\.com\/haragam22\/[\w.-]+$/);
      if (p.live) expect(p.live).toMatch(/^https:\/\//);
    }
  });
  it('never lists an excluded repo', () => {
    const repos = LISTED.map((p) => (p.github.split('/').pop() ?? '').toLowerCase());
    for (const x of [
      'slrai',
      'report-generator',
      'gait-paper',
      'docsgpt',
      'webcmd',
      'daa3',
      'daa4',
      'litmind',
      'poster',
    ])
      expect(repos).not.toContain(x);
  });
});
