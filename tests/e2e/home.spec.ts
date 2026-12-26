import { expect, test } from '@playwright/test';

// F1: the home is the server-rendered skeleton of the film (title, three acts, nine projects,
// credits, actions). F3 adds the film on top of this markup; without JS it is the whole page.

const ACT_TITLES = ['Builds', 'Agents', 'Security'];
const TITLES = [
  'DEEPSIGHT',
  'Jal Drishti',
  'MarketTrace',
  'Karigar',
  'SonicScript',
  'GallaSaathi',
  'Anchor',
  'Crescendo Defence',
  'HORIZON',
];
const UNWRITTEN: string[] = []; // every film project has a write-up (2026-12-13)

test('home names the owner and the headline', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Har Agam Deep Singh');
  await expect(page.locator('main')).toContainText('I build AI agents. Then I make them hard to break.');
});

test('the three acts and nine projects appear in film order', async ({ page }) => {
  await page.goto('/');
  const acts = page.locator('[data-act]');
  await expect(acts.locator('h2 .act-title')).toHaveText(ACT_TITLES);
  await expect(acts.locator('h3')).toHaveText(TITLES.map((t) => new RegExp(t, 'i')));
});

test('every write-up link on the home works: one per film project, and Avyakt in the credits', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const hrefs = await page
    .locator('main a[href^="/work/"]')
    .evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
  expect(hrefs.length).toBe(10);
  expect(hrefs.at(-1)).toBe('/work/avyakt');
  for (const h of hrefs) {
    expect(
      UNWRITTEN.some((id) => h.endsWith(`/${id}`)),
      h,
    ).toBe(false);
    expect((await request.get(h)).status(), h).toBe(200);
  }
  await expect(page.locator('[data-project="deepsight"] a[href="/work/deepsight"]')).toHaveCount(1);
});

test('the actions reach the résumé, the form, Fly and all work', async ({ page }) => {
  await page.goto('/');
  const actions = page.locator('[data-actions]');
  await expect(actions.getByRole('link', { name: 'Download résumé' })).toHaveAttribute(
    'href',
    '/resume-mlsec.pdf',
  );
  await expect(actions.getByRole('link', { name: 'Work with me' })).toHaveAttribute('href', '/work-with-me');
  await expect(actions.getByRole('link', { name: 'Fly it yourself' })).toHaveAttribute('href', '/fly');
  await expect(actions.getByRole('link', { name: 'All work' })).toHaveAttribute('href', '/work');
});

test('the credits come from the résumé', async ({ page }) => {
  await page.goto('/');
  const credits = page.locator('[data-credits]');
  await expect(credits).toContainText('INNOVORTEX 4.0, Nonilion Track, IGDTUW');
  await expect(credits).toContainText('The Corporate Glitch, Delhi edition, Paytm, Noida');
  await expect(credits).toContainText('Verdict, debating competition, IIT Roorkee');
  await expect(credits).toContainText('Applied AI Intern');
  await expect(credits).toContainText('Poly Haven');
  await expect(credits).toContainText('Mar 2026, Jal Drishti');
  await expect(credits).not.toContainText('₹');
  // "Made with": one item per line, no commas (owner, 2026-12-13).
  const made = credits.locator('[data-made-with] li');
  await expect(made).toHaveCount(4);
  await expect(made.first()).toHaveText('Blender');
  for (const t of await made.allTextContents()) expect(t).not.toContain(',');
});

test('the About page names the project behind each win and shows no cash prize', async ({ page }) => {
  await page.goto('/about');
  const results = page.locator('[data-results]');
  const wins: [string, string][] = [
    ['INNOVORTEX 4.0', 'Karigar'],
    ['The Corporate Glitch', 'Anchor'],
    ['Hacktoberfest', 'Anchor'],
    ['Smartohack 3.0', 'Jal Drishti'],
    ['Research Quest', "PTSD and Alzheimer's wearable"],
    ['VisionX', 'Devlens'],
    ['SmoothSwipe', 'A blockchain project'],
  ];
  for (const [event, project] of wins) {
    await expect(results.locator('li', { hasText: event }).locator('[data-project-name]')).toHaveText(
      project,
    );
  }
  await expect(
    results.locator('li', { hasText: 'Smartohack 3.0' }).getByRole('link', { name: 'Jal Drishti' }),
  ).toHaveAttribute('href', '/work/jal-drishti');
  await expect(results).not.toContainText('₹');
});

test('without JavaScript the whole home is there', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('[data-act] h3')).toHaveCount(9);
  await expect(page.locator('[data-credits]')).toBeVisible();
  await expect(page.locator('[data-actions] a')).toHaveCount(4);
  await ctx.close();
});

test('the home loads no dots data and no 3D code', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(urls.filter((u) => /\/data\/|three|fiber|scene/i.test(u))).toEqual([]);
});

// F3: the stills version (no JS, reduced motion, and the base under the film).

test('the first paint is the Act I poster in the title', async ({ page }) => {
  await page.goto('/');
  const poster = page.locator('.title img[fetchpriority="high"]');
  await expect(poster).toHaveCount(1);
  await expect(poster).toHaveAttribute('alt', /Act I/);
  const src = await poster.evaluate((img: HTMLImageElement) => img.currentSrc);
  expect(src).toMatch(/\/film\/posters\/act1-(640|1280)\.webp$/);
  expect(await poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
});

for (const mode of ['no JavaScript', 'reduced motion'] as const)
  test(`with ${mode}, every project and act shows its still`, async ({ browser }) => {
    const ctx = await browser.newContext(
      mode === 'no JavaScript' ? { javaScriptEnabled: false } : { reducedMotion: 'reduce' },
    );
    const page = await ctx.newPage();
    await page.goto('/');
    const stills = page.locator('[data-project] img');
    await expect(stills).toHaveCount(9);
    for (const [i, t] of TITLES.entries())
      await expect(stills.nth(i)).toHaveAttribute('alt', new RegExp(t, 'i'));
    const openers = page.locator('[data-act] .opener img');
    await expect(openers).toHaveCount(3);
    for (const [i, t] of ACT_TITLES.entries())
      await expect(openers.nth(i)).toHaveAttribute('alt', new RegExp(t));
    for (const img of await page.locator('[data-act] img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
    }
    await ctx.close();
  });

test('/fly shows the stills until the worlds load', async ({ page }) => {
  await page.goto('/fly');
  await expect(page.locator('[data-project] img')).toHaveCount(9);
});

test('the credits thank the team by name, set large on their own line', async ({ page }) => {
  await page.goto('/');
  const thanks = page.locator('[data-credits] [data-thanks]');
  await expect(thanks).toContainText(
    'A huge thanks to my family, my wonderful team, seniors and everyone who supported my tech journey',
  );
  const names = thanks.locator('li');
  await expect(names).toHaveText([
    'Garv Nanda',
    'Harasis Singh Lamba',
    'Chitvan Sharma',
    'Sagar Jain',
    'Yogesh Kumar',
    'Karan Bhargava',
    'Piyush Verma',
    'Absar Ansari',
  ]);
  await expect(thanks.locator('[data-teams]')).toHaveText('Byte Society and Team Research Nexus');
  const size = await names.first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(size).toBeGreaterThanOrEqual(20);
});

test('the credits show moments from the journey, each described', async ({ page }) => {
  await page.goto('/');
  const photos = page.locator('[data-credits] [data-journey] img');
  await expect(photos).toHaveCount(12);
  for (const img of await photos.all()) {
    expect((await img.getAttribute('alt'))?.length ?? 0).toBeGreaterThan(10);
    await expect(img).toHaveAttribute('loading', 'lazy');
  }
});
