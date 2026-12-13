import { describe, expect, it } from 'vitest';
import {
  findRedirect,
  forLocalHttp,
  matches,
  parseHeaders,
  parseRange,
  parseRedirects,
  resolveFile,
} from '../../scripts/serve-dist.mjs';

// The e2e server must apply _headers like Cloudflare and survive hostile paths.

describe('serve-dist', () => {
  it('parses _headers blocks and matches wildcard paths', () => {
    const rules = parseHeaders('/*\n  X-A: 1\n/_astro/*\n  Cache-Control: immutable\n');
    expect(rules).toEqual([
      { pattern: '/*', headers: [['X-A', '1']] },
      { pattern: '/_astro/*', headers: [['Cache-Control', 'immutable']] },
    ]);
    expect(matches('/_astro/*', '/_astro/x.js')).toBe(true);
    expect(matches('/_astro/*', '/work')).toBe(false);
  });

  it.each(['/%E0%A4%A', '/../package.json', '/..%2f..%2fpackage.json', '/%2e%2e/.env', '/..%5c.env', '/%00'])(
    'returns no file (404) for %s without throwing',
    async (p) => {
      await expect(resolveFile(p)).resolves.toBeNull();
    },
  );
});

describe('byte ranges (video seeking)', () => {
  it.each([
    ['bytes=0-99', { start: 0, end: 99 }],
    ['bytes=900-', { start: 900, end: 999 }],
    ['bytes=-100', { start: 900, end: 999 }],
    ['bytes=990-2000', { start: 990, end: 999 }],
  ] as const)('%s of 1000 bytes', (h, want) => {
    expect(parseRange(h, 1000)).toEqual(want);
  });

  it.each(['bytes=1000-', 'bytes=50-10', 'items=0-1', 'bytes=a-b', 'bytes=0-1,5-9', 'bytes=-0'])(
    '%s is unsatisfiable',
    (h) => {
      expect(parseRange(h, 1000)).toBe('invalid');
    },
  );

  it('no header means the whole file', () => {
    expect(parseRange(undefined, 1000)).toBeNull();
  });
});

describe('_redirects (as Cloudflare Pages applies them)', () => {
  it('parses source, destination and status, skipping blanks and comments', () => {
    expect(parseRedirects('# old map\n/space /fly 301\n\n/space/ /fly 301\n')).toEqual([
      { from: '/space', to: '/fly', status: 301 },
      { from: '/space/', to: '/fly', status: 301 },
    ]);
  });

  it('defaults to 302 and skips malformed lines', () => {
    expect(parseRedirects('/a /b\n/lonely\n/c /d 999\n')).toEqual([{ from: '/a', to: '/b', status: 302 }]);
  });

  it('finds the rule for an exact path and keeps the query string', () => {
    const rules = parseRedirects('/space /fly 301\n');
    expect(findRedirect(rules, '/space', '?q=agent-security')).toEqual({
      status: 301,
      location: '/fly?q=agent-security',
    });
    expect(findRedirect(rules, '/spaces', '')).toBeNull();
  });
});

describe('forLocalHttp (WebKit e2e server only)', () => {
  const csp =
    "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests";
  it('drops only upgrade-insecure-requests from the CSP', () => {
    expect(forLocalHttp('Content-Security-Policy', csp)).toBe(
      "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",
    );
  });
  it('leaves every other header untouched', () => {
    expect(forLocalHttp('Strict-Transport-Security', 'max-age=31536000')).toBe('max-age=31536000');
    expect(forLocalHttp('X-Frame-Options', 'DENY')).toBe('DENY');
  });
});
