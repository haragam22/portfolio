import { expect, test } from '@playwright/test';

// Gate (Phase 1): the built shell serves, is named Avyakt, and talks to no unknown host.

test('built shell renders the name and headline', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Avyakt/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Har Agam Deep Singh');
  await expect(page.getByText('I build AI agents. Then I make them hard to break.')).toBeVisible();
});

test('shell makes no requests to other origins and logs no errors', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  const errors: string[] = [];
  const origin = new URL(baseURL ?? 'http://localhost:4322').origin;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol !== 'data:' && url.origin !== origin) foreign.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('page background comes from the stage token', async ({ page }) => {
  await page.goto('/');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(8, 7, 6)');
});

test('pages are served with the CSP from public/_headers and run without violations', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  for (const path of ['/', '/work', '/work-with-me', '/work/anchor', '/about', '/space']) {
    const res = await page.goto(path);
    expect(res?.headers()['content-security-policy'], path).toContain("script-src 'self'");
    expect(res?.headers()['x-frame-options'], path).toBe('DENY');
  }
  await page.goto('/');
  const input = page.getByLabel(/type a command/i);
  await input.fill('help');
  await input.press('Enter');
  await expect(page.locator('[data-prompt-out]')).toContainText('open <project>');
  expect(violations).toEqual([]);
});

test('unknown paths return the 404 page with status 404', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing here.');
});

test('body text renders in the film serif', async ({ page }) => {
  await page.goto('/');
  const font = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      loaded: document.fonts.check('16px Domitian'),
      family: getComputedStyle(document.body).fontFamily,
    };
  });
  expect(font.family).toMatch(/^"?Domitian"?/);
  expect(font.loaded).toBe(true);
});

test('old /space links land on /fly with a permanent redirect that keeps the query', async ({ request }) => {
  for (const path of ['/space', '/space/']) {
    const res = await request.get(`${path}?q=agent-security`, { maxRedirects: 0 });
    expect(res.status(), path).toBe(301);
    expect(res.headers()['location'], path).toBe('/fly?q=agent-security');
  }
});

test('the nav offers Work, About, Work with me, Fly and the résumé', async ({ page }) => {
  await page.goto('/fly');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const name of ['Work', 'About', 'Work with me', 'Fly'])
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  await page.locator('summary').click();
  for (const [name, href] of [
    ['Generative AI & Agents', '/resume-genai.pdf'],
    ['ML & AI Security', '/resume-mlsec.pdf'],
  ] as const) {
    const link = page.getByRole('banner').getByRole('link', { name });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', href);
    const response = await page.request.get(href);
    expect(response.headers()['content-type']).toContain('application/pdf');
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
  await expect(nav.getByRole('link', { name: 'Fly', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Map' })).toHaveCount(0);
});

test('keyboard focus on the amber résumé button is visible against it', async ({ page }) => {
  await page.goto('/');
  const btn = page.getByRole('banner').locator('summary');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    if (await btn.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(btn).toBeFocused();
  const s = await btn.evaluate((el) => {
    const c = getComputedStyle(el);
    return {
      outline: c.outlineColor,
      width: parseFloat(c.outlineWidth),
      style: c.outlineStyle,
      bg: c.backgroundColor,
    };
  });
  expect(s.style).not.toBe('none');
  expect(s.width).toBeGreaterThanOrEqual(2);
  expect(s.outline).not.toBe(s.bg);
});
