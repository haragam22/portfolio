// Render hosting (owner 2026-12-13). public/_headers and public/_redirects (Cloudflare's format) stay
// the single source; render.yaml is generated from them by scripts/render-yaml.ts and pinned by
// tests/unit/renderConfig.test.ts. Values are written as JSON strings, which are valid YAML scalars.

export interface HeaderRule {
  path: string;
  name: string;
  value: string;
}

export interface Redirect {
  source: string;
  destination: string;
}

const meaningful = (text: string) =>
  text.split(/\r?\n/).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));

export function parseHeaders(text: string): HeaderRule[] {
  const out: HeaderRule[] = [];
  let path = '';
  for (const line of meaningful(text)) {
    if (!/^\s/.test(line)) {
      path = line.trim();
      continue;
    }
    const i = line.indexOf(':');
    if (i < 0 || !path) continue;
    out.push({ path, name: line.slice(0, i).trim(), value: line.slice(i + 1).trim() });
  }
  return out;
}

export function parseRedirects(text: string): Redirect[] {
  return meaningful(text).map((l) => {
    const [source = '', destination = ''] = l.trim().split(/\s+/);
    return { source, destination };
  });
}

export function renderYaml(headersText: string, redirectsText: string): string {
  const q = (s: string) => JSON.stringify(s);
  const lines = [
    '# Generated from public/_headers and public/_redirects by `node scripts/render-yaml.ts`.',
    '# Do not edit by hand: tests/unit/renderConfig.test.ts fails when it drifts.',
    'services:',
    '  - type: web',
    '    name: portfolio',
    '    runtime: static',
    '    buildCommand: npm ci && npm run build',
    '    staticPublishPath: ./dist',
    '    envVars:',
    '      - key: PUBLIC_WEB3FORMS_KEY',
    '        sync: false',
    '    headers:',
  ];
  for (const h of parseHeaders(headersText)) {
    lines.push(`      - path: ${q(h.path)}`, `        name: ${q(h.name)}`, `        value: ${q(h.value)}`);
  }
  lines.push('    routes:');
  for (const r of parseRedirects(redirectsText)) {
    lines.push(
      '      - type: redirect',
      `        source: ${q(r.source)}`,
      `        destination: ${q(r.destination)}`,
    );
  }
  return lines.join('\n') + '\n';
}

/** vercel.json from the same two files. Vercel matches paths with a pattern, so `/film/*` is `/film/(.*)`. */
export function vercelJson(headersText: string, redirectsText: string): string {
  const byPath = new Map<string, { key: string; value: string }[]>();
  for (const { path, name, value } of parseHeaders(headersText)) {
    const source = path.replace(/\*$/, '(.*)');
    byPath.set(source, [...(byPath.get(source) ?? []), { key: name, value }]);
  }
  const config = {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: 'astro',
    installCommand: 'npm ci',
    // VERCEL=1 is set here because Vercel only passes it when system variables are enabled, and the
    // check for a missing form key depends on it (src/lib/env.ts).
    buildCommand: 'VERCEL=1 npm run build',
    outputDirectory: 'dist',
    trailingSlash: false,
    redirects: parseRedirects(redirectsText).map((r) => ({ ...r, statusCode: 301 })),
    headers: [...byPath].map(([source, headers]) => ({ source, headers })),
  };
  return JSON.stringify(config, null, 2) + '\n';
}
