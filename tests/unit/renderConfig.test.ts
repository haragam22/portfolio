// Render hosting (owner 2026-12-13): render.yaml is generated from public/_headers and
// public/_redirects (the Cloudflare files), so the two hosts never drift. Regenerate with
// `node scripts/render-yaml.ts`.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseHeaders, parseRedirects, renderYaml } from '../../src/lib/renderConfig';

const headers = readFileSync('public/_headers', 'utf8');
const redirects = readFileSync('public/_redirects', 'utf8');

describe('render.yaml', () => {
  it('parses every header rule, path by path', () => {
    const h = parseHeaders(headers);
    expect(h.find((r) => r.path === '/*' && r.name === 'X-Frame-Options')?.value).toBe('DENY');
    expect(h.find((r) => r.path === '/*' && r.name === 'Content-Security-Policy')?.value).toContain(
      "script-src 'self'",
    );
    expect(h.filter((r) => r.name === 'Cache-Control').map((r) => r.path)).toEqual([
      '/_astro/*',
      '/film/*',
      '/fly/*',
      '/audio/*',
    ]);
  });

  it('parses the redirects', () => {
    expect(parseRedirects(redirects)).toContainEqual({ source: '/space', destination: '/fly' });
    expect(parseRedirects(redirects)).toContainEqual({
      source: '/work/white-box-composer',
      destination: '/work/sonicscript',
    });
  });

  it('is a static site built from dist with the form key as a secret', () => {
    const y = renderYaml(headers, redirects);
    expect(y).toContain('runtime: static');
    expect(y).toContain('buildCommand: npm ci && npm run build');
    expect(y).toContain('staticPublishPath: ./dist');
    expect(y).toMatch(/- key: PUBLIC_WEB3FORMS_KEY\n\s+sync: false/);
  });

  it('is committed exactly as generated', () => {
    expect(readFileSync('render.yaml', 'utf8')).toBe(renderYaml(headers, redirects));
  });
});
