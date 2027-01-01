// Independent black-box audit. Serve the production dist on port 4349.
import assert from 'node:assert/strict';
import { writeFileSync, readdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
const origin = 'https://www.haragam.dev';
const base = 'http://localhost:4349';
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
    baseURL: base,
  });
  const page = await ctx.newPage();
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === base ? route.continue() : route.abort(),
  );
  async function get(path, mime, alternate = false) {
    const r = await ctx.request.get(path, { maxRedirects: 0 });
    assert.equal(r.status(), 200, path);
    assert.ok(r.headers()['content-type'].includes(mime), path);
    if (alternate) assert.equal(r.headers()['x-robots-tag'], 'noindex');
    return r;
  }
  async function xml(path, selector) {
    const raw = await (await get(path, 'xml')).text();
    const items = await page.evaluate(
      ([text, sel]) => {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        if (doc.querySelector('parsererror')) throw Error('Malformed XML');
        return Array.from(doc.querySelectorAll(sel), (n) => n.textContent);
      },
      [raw, selector],
    );
    assert.ok(items.length);
    return items;
  }
  const robots = await (await get('/robots.txt', 'text/plain')).text();
  assert.equal(robots.trim(), 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml');
  const urls = await xml('/sitemap.xml', 'urlset > url > loc');
  const rss = await xml('/feed.xml', 'rss > channel > item > link');
  const llms = await (await get('/llms.txt', 'text/plain', true)).text();
  const person = await (await get('/profile.json', 'application/json', true)).json();
  const projects = await (await get('/projects.json', 'application/json', true)).json();
  assert.equal(person.name, 'Har Agam Deep Singh');
  assert.equal(person.website, origin + '/');
  assert.equal(person.resume, origin + '/resume');
  assert.equal(new Set(urls).size, urls.length);
  const paths = readdirSync('dist', { recursive: true })
    .map((x) => x.replaceAll('\\', '/'))
    .filter((x) => x.endsWith('index.html'))
    .map((x) => origin + '/' + x.slice(0, -10).replace(/\/$/, ''));
  assert.deepEqual([...urls].sort(), paths.sort());
  const transcript = [],
    pages = [],
    links = new Map();
  let inventory = [];
  for (const url of urls) {
    const path = new URL(url).pathname;
    const r = await page.goto(path);
    assert.equal(r.status(), 200, url);
    assert.equal(page.url(), base + path);
    assert.doesNotMatch(r.headers()['x-robots-tag'] ?? '', /noindex/i);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), url);
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /^index,follow/);
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), url);
    assert.equal(await page.locator('h1').count(), 1);
    const text = await page.locator('body').innerText();
    transcript.push(url + '\n' + text);
    const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())[
      '@graph'
    ];
    const owner = graph.find((n) => n['@type'] === 'Person');
    assert.equal(owner.name, person.name);
    assert.deepEqual(new Set(owner.sameAs), new Set([person.github, person.linkedin]));
    assert.ok(graph.some((n) => n.url === url && n['@id'] === url + '#page'));
    const headings = (await page.locator('main h2:visible').allInnerTexts()).filter((h) => h.trim());
    if (path === '/') assert.ok(!headings.includes('This film has a score.'));
    if (path === '/work')
      inventory = await page.locator('[data-dir-list] li[data-id]').evaluateAll((ns) =>
        ns.map((n) => ({
          id: n.dataset.id,
          title: n.dataset.title,
          tier: n.closest('[data-tier]').dataset.tier,
        })),
      );
    if (path === '/resume') {
      assert.ok(text.includes(person.career));
      assert.ok(text.includes(person.education));
      assert.equal(await page.locator('a[download]').count(), 2);
    }
    if (path.startsWith('/work/')) {
      const item = projects.find((p) => p.url === url);
      assert.ok(item, url);
      assert.ok(
        graph.some(
          (n) =>
            n.name === item.title && n.description === item.summary && n.codeRepository === item.repository,
        ),
      );
      assert.ok(headings.length >= 3, url);
      assert.ok(text.includes(item.title), url);
      assert.ok(llms.includes('(' + url + ')'));
    }
    links.set(
      url,
      await page.locator('a[href]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href'))),
    );
    pages.push({ url, title: await page.title(), words: text.trim().split(/\s+/).length, headings });
  }
  assert.equal(projects.length, urls.filter((x) => x.startsWith(origin + '/work/')).length);
  assert.equal(new Set(pages.map((p) => p.title)).size, pages.length);
  const reached = new Set([origin + '/']);
  for (const url of reached)
    for (const link of links.get(url) ?? []) {
      const target = new URL(link, url);
      if (target.origin === origin && urls.includes(origin + target.pathname))
        reached.add(origin + target.pathname);
    }
  assert.deepEqual([...reached].sort(), [...urls].sort());
  for (const [, link] of llms.matchAll(/\]\(([^)]+)\)/g)) {
    const u = new URL(link);
    assert.equal(u.protocol, 'https:');
    if (u.origin === origin)
      assert.ok(urls.includes(link) || ['/profile.json', '/projects.json'].includes(u.pathname), link);
  }
  for (const link of rss) assert.ok(llms.includes(link));
  for (const path of ['/resume-genai.pdf', '/resume-mlsec.pdf'])
    assert.equal((await (await get(path, 'application/pdf')).body()).subarray(0, 5).toString(), '%PDF-');
  assert.equal((await page.goto('/audit-unknown')).status(), 404);
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex');
  assert.ok(inventory.length >= projects.length);
  const directoryOnly = inventory.filter((i) => !projects.some((p) => p.id === i.id));
  writeFileSync('docs/crawler-readable.txt', transcript.join('\n\n') + '\n');
  writeFileSync(
    'docs/crawler-inventory.json',
    JSON.stringify({ pages, rss, projects: projects.map((p) => p.url), directoryOnly }, null, 2) + '\n',
  );
  console.log({
    pages: pages.length,
    directory: inventory.length,
    caseStudies: projects.length,
    directoryOnly: directoryOnly.length,
    rss,
  });
} finally {
  await browser.close();
}
