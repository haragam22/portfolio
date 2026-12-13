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
