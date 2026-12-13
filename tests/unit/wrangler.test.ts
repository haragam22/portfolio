// Cloudflare Workers Builds deploys with `npx wrangler deploy`; the output folder comes from
// wrangler.jsonc (Workers Builds has no output-directory field). Static assets only, no Worker code.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync('wrangler.jsonc', 'utf8')
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/,(\s*[}\]])/g, '$1');
const cfg = JSON.parse(raw) as {
  name: string;
  compatibility_date: string;
  main?: string;
  assets: { directory: string; not_found_handling: string; html_handling?: string };
};

describe('wrangler.jsonc', () => {
  it('serves the Astro build output as static assets, with no Worker script', () => {
    expect(cfg.assets.directory).toBe('./dist');
    expect(cfg.main).toBeUndefined();
  });
  it('answers unknown paths with the site 404 page', () => {
    expect(cfg.assets.not_found_handling).toBe('404-page');
  });
  it('has a name and a compatibility date', () => {
    expect(cfg.name).toMatch(/^[a-z0-9-]+$/);
    expect(cfg.compatibility_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
