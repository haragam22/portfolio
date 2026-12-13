import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Gate (Phase 1): the deployed shell must ship CSP and security headers.
// Cloudflare Pages applies public/_headers; this test pins its contents.

function parseHeaders(text: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | null = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      current = new Map();
      rules.set(raw.trim(), current);
      continue;
    }
    if (!current) throw new Error(`header line before any path: ${raw}`);
    const idx = raw.indexOf(':');
    current.set(raw.slice(0, idx).trim().toLowerCase(), raw.slice(idx + 1).trim());
  }
  return rules;
}

function directives(csp: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const part of csp.split(';')) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) out.set(name, values);
  }
  return out;
}

const headers = parseHeaders(readFileSync('public/_headers', 'utf8'));
const all = headers.get('/*') ?? new Map<string, string>();

describe('public/_headers', () => {
  it('applies a header block to every path', () => {
    expect(headers.has('/*')).toBe(true);
  });

  it('sets a strict Content-Security-Policy', () => {
    const csp = directives(all.get('content-security-policy') ?? '');
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
  });

  it('allows network writes only to self and Web3Forms', () => {
    const csp = directives(all.get('content-security-policy') ?? '');
    expect(csp.get('connect-src')?.sort()).toEqual(["'self'", 'blob:', 'https://api.web3forms.com'].sort());
  });

  it('allows scripts from self only: no eval, inline, data:, blob:, wildcard or remote', () => {
    const csp = directives(all.get('content-security-policy') ?? '');
    expect(csp.get('script-src')).toEqual(["'self'"]);
  });

  it('allows blob: only for the film (media) and /fly textures (img, connect), never for code', () => {
    const csp = directives(all.get('content-security-policy') ?? '');
    expect(csp.get('media-src')?.sort()).toEqual(["'self'", 'blob:'].sort());
    expect(csp.get('img-src')?.sort()).toEqual(["'self'", 'blob:', 'data:'].sort());
    for (const d of ['script-src', 'default-src', 'font-src', 'worker-src', 'style-src'])
      expect(csp.get(d) ?? [], d).not.toContain('blob:');
  });

  it('caches the film, /fly worlds and score for a day (names are not hashed, so a re-render shows up next day)', () => {
    for (const path of ['/film/*', '/fly/*', '/audio/*']) {
      const cc = headers.get(path)?.get('cache-control') ?? '';
      expect(cc, path).toMatch(/\bpublic\b/);
      expect(cc, path).toMatch(/max-age=86400\b/);
      expect(cc, path).not.toMatch(/immutable/);
    }
  });

  it('isolates the browsing context', () => {
    expect(all.get('cross-origin-opener-policy')).toBe('same-origin');
  });

  it('sets the standard hardening headers', () => {
    expect(all.get('x-content-type-options')).toBe('nosniff');
    expect(all.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(all.get('x-frame-options')).toBe('DENY');
    expect(all.get('strict-transport-security')).toMatch(/max-age=\d{8,}/);
    expect(all.get('strict-transport-security')).toMatch(/includeSubDomains/);
    expect(all.get('permissions-policy')).toMatch(/camera=\(\)/);
    expect(all.get('permissions-policy')).toMatch(/microphone=\(\)/);
    expect(all.get('permissions-policy')).toMatch(/geolocation=\(\)/);
  });
});

describe('public/_redirects', () => {
  it('sends the retired /space map to /fly with a permanent redirect', () => {
    const lines = readFileSync('public/_redirects', 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    expect(lines).toEqual([
      '/space /fly 301',
      '/space/ /fly 301',
      '/work/white-box-composer /work/sonicscript 301',
      '/work/white-box-composer/ /work/sonicscript 301',
    ]);
  });
});
