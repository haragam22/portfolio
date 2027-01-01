import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';

// Static checks on the built site (Playwright's webServer has just run `npm run build`).
// CSP is script-src 'self', so no built page may carry an inline executable script.

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk('dist');
const html = files.filter((f) => f.endsWith('.html'));

test('no inline executable scripts or inline event handlers in built HTML', () => {
  expect(html.length).toBeGreaterThan(5);
  for (const f of html) {
    const src = readFileSync(f, 'utf8');
    const tags = src.match(/<script\b[^>]*>/gi) ?? [];
    for (const t of tags) {
      if (t === '<script type="application/ld+json">') {
        const data = src.split(t)[1]?.split('</script>')[0] ?? '';
        expect(JSON.parse(data)['@context']).toBe('https://schema.org');
        expect(data).not.toContain('<');
      } else expect(t, f).toMatch(/\bsrc=/);
    }
    expect(src, f).not.toMatch(/\son[a-z]+\s*=/i);
    expect(src, f).not.toMatch(/javascript:/i);
  }
});

test('the dots data is not shipped and no file reaches the Cloudflare limit', () => {
  expect(files.some((f) => f.replace(/\\/g, '/').startsWith('dist/data/'))).toBe(false);
  for (const f of files) expect(statSync(f).size, f).toBeLessThan(25 * 1024 * 1024);
});

test('the 3D renderer ships only in a lazy chunk, never in what a page loads up front (F4)', () => {
  const js = files.filter((x) => x.endsWith('.js'));
  const withRenderer = js.filter((f) => readFileSync(f, 'utf8').includes('WebGLRenderer'));
  expect(withRenderer.length).toBeGreaterThan(0);
  // Every script a page loads, plus everything those import statically (not import()).
  const eager = new Set<string>();
  const visit = (f: string) => {
    if (eager.has(f)) return;
    eager.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:^|[;}\s])import\s*(?:[^'"()]*?from\s*)?["']([^"']+\.js)["']/g))
      visit(join(dirname(f), m[1] ?? ''));
  };
  for (const h of files.filter((x) => x.endsWith('.html'))) {
    for (const m of readFileSync(h, 'utf8').matchAll(/<script[^>]*src="\/([^"]+\.js)"/g))
      visit(join('dist', m[1] ?? ''));
  }
  expect(eager.size).toBeGreaterThan(0);
  for (const f of eager)
    expect(
      withRenderer.map((x) => resolve(x)),
      f,
    ).not.toContain(resolve(f));
});

test('excluded projects never appear in the build', () => {
  for (const f of files.filter((x) => /\.(html|js|xml|json)$/.test(x))) {
    const src = readFileSync(f, 'utf8').toLowerCase();
    for (const banned of ['slrai', 'report-generator', 'gait-paper'])
      expect(src, `${f}: ${banned}`).not.toContain(banned);
  }
});

test('robots.txt points at the sitemap on the same address', () => {
  expect(readFileSync('dist/robots.txt', 'utf8')).toContain('Sitemap: https://www.haragam.dev/sitemap.xml');
});

test('sitemap lists every page and project on www.haragam.dev', () => {
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  for (const p of ['/', '/work', '/about', '/work-with-me', '/fly', '/work/karigar', '/work/anchor']) {
    expect(xml).toContain(`<loc>https://www.haragam.dev${p === '/' ? '/' : p}</loc>`);
  }
  expect(xml).not.toContain('/space');
});

test('every page has a title, description, canonical and Open Graph image', () => {
  for (const f of html.filter((x) => !x.endsWith('404.html'))) {
    const src = readFileSync(f, 'utf8');
    expect(src, f).toMatch(/<title>[^<]+<\/title>/);
    expect(src, f).toMatch(/<meta name="description" content="[^"]{20,}"/);
    expect(src, f).toMatch(/<link rel="canonical" href="https:\/\/www\.haragam\.dev\/([^"]*[^"/])?"/);
    expect(src, f).toMatch(/<meta property="og:image" content="https:\/\/www\.haragam\.dev\/og\.png"/);
  }
  expect(statSync('dist/og.png').size).toBeGreaterThan(5000);
});
