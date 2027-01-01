import { test, expect } from '@playwright/test';
test('public discovery contract without JavaScript', async ({ browser, request, baseURL }) => {
  const origin = 'https://www.haragam.dev';
  const xml = await (await request.get('/sitemap.xml')).text();
  const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1] ?? '');
  expect(urls).toContain(origin + '/resume');
  const page = await browser.newPage({ baseURL: baseURL ?? '', javaScriptEnabled: false });
  const titles = new Set(),
    descriptions = new Set(),
    links = new Set<string>();
  for (const url of urls) {
    expect(new URL(url).origin).toBe(origin);
    const path = new URL(url).pathname;
    expect((await page.goto(path + '?utm_source=test'))?.status()).toBe(200);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /^index/);
    await expect(page.locator('h1')).toHaveCount(1);
    const graph = JSON.parse(
      await page
        .locator('script[type="application/ld+json"]')
        .textContent()
        .then((t) => t ?? ''),
    )['@graph'];
    expect(graph).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ '@id': origin + '/#person' }),
        expect.objectContaining({ url }),
      ]),
    );
    if (path.startsWith('/work/')) {
      const title = await page.locator('h1').innerText();
      const summary = await page.locator('main header .lede').first().innerText();
      expect(graph).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: title, description: summary })]),
      );
    }
    titles.add(await page.title());
    descriptions.add(await page.locator('meta[name=description]').getAttribute('content'));
    for (const href of await page
      .locator('a[href]')
      .evaluateAll((a) => a.map((x) => x.getAttribute('href') ?? '')))
      if (href.startsWith('/')) links.add(href.split('#')[0] ?? '');
  }
  const feed = await (await request.get('/feed.xml')).text();
  expect(
    await page.evaluate(
      (xml) =>
        new DOMParser().parseFromString(xml, 'application/xml').querySelectorAll('rss channel item link')
          .length,
      feed,
    ),
  ).toBeGreaterThan(0);
  await page.close();
  expect(titles.size).toBe(urls.length);
  expect(descriptions.size).toBe(urls.length);
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200);
  for (const path of ['/profile.json', '/projects.json']) {
    const res = await request.get(path);
    expect(res.headers()['content-type']).toContain('application/json');
    expect(res.headers()['x-robots-tag']).toBe('noindex');
    expect(JSON.stringify(await res.json())).not.toMatch(/@gmail|web3forms|localhost/i);
  }
  const directory = await (await request.get('/llms.txt')).text();
  for (const project of await (await request.get('/projects.json')).json()) {
    expect(urls).toContain(project.url);
    expect(directory).toContain(project.url);
  }
  expect(await (await request.get('/feed.xml')).text()).toContain('<rss');
});

test('résumé is readable at phone and desktop widths', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/resume');
  for (const width of [320, 375, 414, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  const download = page.waitForEvent('download');
  await page.locator('a[download]').first().click();
  expect((await download).suggestedFilename()).toBe('resume-genai.pdf');
  expect(errors).toEqual([]);
});

test('production SDK queues one event per target and ignores unknown paths', async ({ page, request }) => {
  const domain = 'https://www.haragam.dev';
  let scripts = 0;
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== domain) return route.abort();
    if (u.pathname === '/_vercel/insights/script.js') {
      scripts++;
      return route.fulfill({ contentType: 'application/javascript', body: '/* offline SDK boundary */' });
    }
    return route.fulfill({ response: await request.get(u.pathname) });
  });
  await page.goto(domain + '/resume?utm_source=linkedin&q=private');
  await expect.poll(() => scripts).toBe(1);
  await page.evaluate(() => {
    document.addEventListener('click', (e) => e.preventDefault());
    for (const a of document.querySelectorAll<HTMLAnchorElement>('a[download],a[href^="mailto:"]')) {
      a.click();
      a.click();
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  const events = () =>
    page.evaluate(() => {
      const queue = (window as unknown as { vaq: [string, { name: string }][] }).vaq;
      return queue.filter(([kind]) => kind === 'event').map(([, payload]) => payload.name);
    });
  await expect.poll(events).toContain('scroll_90');
  const names = await events();
  expect(names.filter((n) => n === 'resume_view')).toHaveLength(1);
  expect(names.filter((n) => n === 'resume_download')).toHaveLength(2);
  expect(names.filter((n) => n === 'email_click')).toHaveLength(1);
  const payload = await page.evaluate(() => {
    const queue = (window as unknown as { vaq: [string, (e: { url: string }) => { url: string }][] }).vaq;
    return JSON.stringify([
      queue,
      queue.find(([kind]) => kind === 'beforeSend')?.[1]({ url: location.href }),
    ]);
  });
  expect(payload).toContain('linkedin');
  expect(payload).not.toContain('private');
  await page.goto(domain + '/missing-private');
  expect(scripts).toBe(1);
});
test('data saver keeps desktop stills', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  );
  await page.goto('/');
  await expect(page.locator('[data-film-root]')).toBeHidden();
});
