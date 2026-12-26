// Static server for dist/ used by the e2e tests. Unlike `astro preview` it applies the
// rules in public/_headers and public/_redirects (as Cloudflare Pages does), so the tests run under the real CSP,
// and it can run next to another preview server.
// Usage: node scripts/serve-dist.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve('dist');
const PORT = Number(process.argv[2] ?? 4321);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
};

/**
 * Parse a single `Range: bytes=…` header (video seeking needs 206 responses).
 * Returns null without a header, 'invalid' when unsatisfiable or not a single byte range.
 */
export function parseRange(header, size) {
  if (header === undefined) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === '' && m[2] === '')) return 'invalid';
  let start, end;
  if (m[1] === '') {
    const n = Number(m[2]);
    if (n === 0) return 'invalid';
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return 'invalid';
  return { start, end };
}

/** Parse Cloudflare `_headers`: a path pattern line, then indented `Name: value` lines. */
export function parseHeaders(text) {
  const rules = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: [] };
      rules.push(current);
    } else if (current) {
      const i = line.indexOf(':');
      if (i > 0) current.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);

/** Parse Cloudflare `_redirects`: `source destination [status]` per line; status defaults to 302. */
export function parseRedirects(text) {
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const [from, to, code, ...rest] = t.split(/\s+/);
    const status = code === undefined ? 302 : Number(code);
    if (!to || rest.length || !REDIRECT_CODES.has(status)) continue;
    rules.push({ from, to, status });
  }
  return rules;
}

/** The redirect for an exact path, keeping the query string (as Cloudflare does), or null. */
export function findRedirect(rules, path, search) {
  const rule = rules.find((r) => r.from === path);
  return rule ? { status: rule.status, location: rule.to + search } : null;
}

export function matches(pattern, path) {
  if (pattern.endsWith('*')) return path.startsWith(pattern.slice(0, -1));
  return path === pattern;
}

/** Map a URL path to a file inside dist/, or null (404) for anything outside it or malformed. */
export async function resolveFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null; // malformed percent-encoding
  }
  if (decoded.includes('\0')) return null;
  const clean = normalize(decoded).replace(/^([/\\])+/, '');
  const base = join(ROOT, clean);
  if (base !== ROOT && !base.startsWith(ROOT + sep)) return null;
  for (const candidate of [base, join(base, 'index.html'), `${base}.html`]) {
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch {
      /* try next */
    }
  }
  return null;
}

/**
 * For a plain-http local server only (SERVE_HTTP_LOCAL=1, used by the WebKit e2e project): drop
 * upgrade-insecure-requests, which WebKit applies even to http://localhost. Every other directive
 * is served exactly as in public/_headers.
 */
export function forLocalHttp(name, value) {
  if (name.toLowerCase() !== 'content-security-policy') return value;
  return value
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d && d !== 'upgrade-insecure-requests')
    .join('; ');
}

const LOCAL_HTTP = process.env.SERVE_HTTP_LOCAL === '1';

async function main() {
  createServer(async (req, res) => {
    try {
      // Read per request: a second server may start before the build has written dist/_headers.
      const rules = parseHeaders(await readFile(join(ROOT, '_headers'), 'utf8').catch(() => ''));
      const url = new URL(req.url ?? '/', 'http://x');
      const path = url.pathname;
      const redirect = findRedirect(
        parseRedirects(await readFile(join(ROOT, '_redirects'), 'utf8').catch(() => '')),
        path,
        url.search,
      );
      if (redirect) {
        res.statusCode = redirect.status;
        res.setHeader('Location', redirect.location);
        res.end();
        return;
      }
      for (const rule of rules)
        if (matches(rule.pattern, path))
          for (const [k, v] of rule.headers) res.setHeader(k, LOCAL_HTTP ? forLocalHttp(k, v) : v);
      const file = await resolveFile(path);
      const target = file ?? join(ROOT, '404.html');
      const body = await readFile(target);
      res.setHeader('Content-Type', TYPES[extname(target)] ?? 'application/octet-stream');
      const range = file ? parseRange(req.headers.range, body.length) : null;
      if (range === 'invalid') {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${body.length}`);
        res.end();
        return;
      }
      if (file) res.setHeader('Accept-Ranges', 'bytes');
      const part = range ? body.subarray(range.start, range.end + 1) : body;
      if (range) res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${body.length}`);
      res.statusCode = !file ? 404 : range ? 206 : 200;
      res.setHeader('Content-Length', part.length);
      res.end(req.method === 'HEAD' ? undefined : part);
    } catch {
      res.statusCode = 404;
      res.end('Not found');
    }
  }).listen(PORT, '127.0.0.1', () => console.log(`serving dist on http://localhost:${PORT}`));
}

// Start only when run directly (`node scripts/serve-dist.mjs`), not when imported by tests.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
