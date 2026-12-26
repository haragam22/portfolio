import { LISTED } from '../../src/data/directory';
import { expect, test, type Page } from '@playwright/test';

// Gate (Phase 2): a visitor understands who the owner is and reaches any project or either
// résumé without the 3D bundle; Directory filters; prompt bar; no broken links.

const PAGES = ['/', '/work', '/fly', '/about', '/work-with-me'];
const PROJECTS = [
  'karigar',
  'gallasaathi',
  'sonicscript',
  'deepsight',
  'jal-drishti',
  'markettrace',
  'crescendo-defence',
  'horizon',
  'anchor',
  'avyakt',
];
// /work lists the write-ups plus every other project in content.md (src/data/directory.ts).
const ALL = PROJECTS.length + LISTED.length;

async function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

// The home's own tests live in home.spec.ts (film site, 2026-12-12).

test('every case study page renders with no JS errors and no 3D bundle', async ({ page }) => {
  const errors = await trackErrors(page);
  const scripts: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'script') scripts.push(r.url());
  });
  for (const id of PROJECTS) {
    await page.goto(`/work/${id}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Problem' })).toBeVisible();
  }
  expect(errors).toEqual([]);
  expect(scripts.filter((s) => /three|fiber|scene/i.test(s))).toEqual([]);
});

test('both résumé PDFs are served', async ({ request }) => {
  for (const p of ['/resume-genai.pdf', '/resume-mlsec.pdf']) {
    const r = await request.get(p);
    expect(r.status()).toBe(200);
    expect((await r.body()).subarray(0, 4).toString()).toBe('%PDF');
  }
});

test('content is complete with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/work');
  await expect(page.locator('[data-dir-list] li:visible')).toHaveCount(ALL);
  await page.goto('/work/anchor');
  await expect(page.getByRole('heading', { level: 1, name: 'Anchor' })).toBeVisible();
  await ctx.close();
});

test.describe('directory', () => {
  test('filters by side, domain and search, and keeps state in the URL', async ({ page }) => {
    await page.goto('/work');
    const rows = page.locator('[data-dir-list] li:visible');
    await expect(rows).toHaveCount(ALL);
    await page.getByRole('radio', { name: 'Break' }).check();
    await expect(rows).toHaveCount(3);
    await expect(page).toHaveURL(/side=break/);
    await page.getByRole('searchbox', { name: 'Search' }).fill('jailbreak');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Crescendo Defence');
    await expect(page.locator('[data-dir-count]')).toHaveText('1 project');
    await page.getByRole('radio', { name: 'All' }).first().check();
    await page.getByRole('searchbox', { name: 'Search' }).fill('');
    await page.getByRole('radio', { name: 'Products' }).check();
    await expect(rows).toHaveCount(7 + LISTED.filter((p) => p.domain === 'builds').length);
    await expect(page).toHaveURL(/domain=builds/);
    await page.getByRole('radio', { name: 'Security and networks' }).check();
    await expect(rows).toHaveCount(3 + LISTED.filter((p) => p.domain === 'security-networks').length);
    await page.getByRole('searchbox', { name: 'Search' }).fill('zzzz-nothing');
    await expect(page.locator('[data-dir-empty]')).toBeVisible();
  });

  test('groups projects into Flagship, Research and Archive, Anchor first; empty groups hide', async ({
    page,
  }) => {
    await page.goto('/work');
    await expect(page.locator('[data-tier] h2')).toHaveText([
      'Flagship engineering',
      'Research and advanced systems',
      'The archive',
    ]);
    const ids = (tier: string) =>
      page
        .locator(`[data-tier="${tier}"] li[data-id]`)
        .evaluateAll((els) => els.map((e) => e.getAttribute('data-id')));
    expect(await ids('flagship')).toEqual(['anchor', 'karigar', 'sonicscript']);
    expect(await ids('research')).toEqual([
      'crescendo-defence',
      'horizon',
      'thermal-edge',
      'devlens',
      'avyakt',
    ]);
    await expect(page.locator('[data-dir-list] li:visible').first()).toContainText('Anchor');
    await page.getByRole('searchbox', { name: 'Search' }).fill('jailbreak');
    await expect(page.locator('[data-tier="flagship"]')).toBeHidden();
    await expect(page.locator('[data-tier="archive"]')).toBeHidden();
    await expect(page.locator('[data-tier="research"]')).toBeVisible();
  });

  test('restores filters from a shared URL and ignores junk', async ({ page }) => {
    await page.goto('/work?side=build&q=agents');
    await expect(page.locator('[data-dir-list] li:visible').first()).toContainText('Karigar');
    await page.goto('/work?side=%3Cscript%3E&domain=evil');
    await expect(page.locator('[data-dir-list] li:visible')).toHaveCount(ALL);
  });

  test('every project is listed with its line and a GitHub link; write-ups open as pages', async ({
    page,
  }) => {
    await page.goto('/work');
    const rows = page.locator('[data-dir-list] li');
    await expect(rows).toHaveCount(ALL);
    for (const p of LISTED) {
      const row = page.locator(`[data-dir-list] li[data-id="${p.id}"]`);
      await expect(row).toContainText(p.title);
      await expect(row).toContainText(p.oneLiner);
      await expect(row.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', p.github);
      if (p.live) await expect(row.getByRole('link', { name: 'Live' })).toHaveAttribute('href', p.live);
    }
    const anchor = page.locator('[data-dir-list] li[data-id="anchor"]');
    await expect(anchor.getByRole('link', { name: 'Anchor', exact: true })).toHaveAttribute(
      'href',
      '/work/anchor',
    );
    await expect(anchor.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/haragam22/anchor',
    );
    await page.getByRole('searchbox', { name: 'Search' }).fill('sonar');
    await expect(page.locator('[data-dir-list] li:visible').first()).toContainText('DEEPSIGHT');
  });
});

test.describe('prompt bar', () => {
  test('help prints commands; injection stays text; open navigates', async ({ page }) => {
    await page.goto('/');
    const input = page.getByLabel(/type a command/i);
    await input.fill('help');
    await input.press('Enter');
    await expect(page.locator('[data-prompt-out]')).toContainText('open <project>');

    await input.fill('<img src=x onerror="window.__pwned=1">');
    await input.press('Enter');
    await expect(page.locator('[data-prompt-out]')).toContainText('Unknown command');
    expect(await page.locator('[data-prompt-out] img').count()).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();

    await input.fill('open crescendo-defence');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/work\/crescendo-defence$/);
  });

  test('search command lands on the filtered directory', async ({ page }) => {
    await page.goto('/');
    const input = page.getByLabel(/type a command/i);
    await input.fill('search voice');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/work\?q=voice/);
    await expect(page.locator('[data-dir-list] li:visible').first()).toContainText('GallaSaathi');
  });
});

test('no broken internal links on any page', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const p of [...PAGES, ...PROJECTS.map((id) => `/work/${id}`)]) {
    await page.goto(p);
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') ?? ''));
    for (const h of hrefs) if (h.startsWith('/') && !h.startsWith('//')) seen.add(h.split('#')[0] ?? h);
  }
  for (const h of seen) {
    const r = await request.get(h);
    expect(r.status(), h).toBe(200);
  }
});

test('external links are https or mailto only', async ({ page }) => {
  for (const p of [...PAGES, ...PROJECTS.map((id) => `/work/${id}`)]) {
    await page.goto(p);
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') ?? ''));
    for (const h of hrefs.filter((x) => !x.startsWith('/') && !x.startsWith('#'))) {
      expect(h, `${p}: ${h}`).toMatch(/^(https:\/\/|mailto:)/);
    }
  }
});

async function tabThrough(page: Page, steps: number) {
  const reached: { name: string; outline: string }[] = [];
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press('Tab');
    reached.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return { name: '', outline: 'none' };
        // A control may draw its ring on a wrapper (the prompt row uses :focus-within).
        const ring = el.closest('[data-focus-ring]') ?? el;
        const own = getComputedStyle(el).outlineStyle;
        return {
          name: el.getAttribute('name') ?? el.textContent?.trim() ?? '',
          outline: own !== 'none' ? own : getComputedStyle(ring).outlineStyle,
        };
      }),
    );
  }
  return reached;
}

test('keyboard-only: skip link, nav and form are reachable with visible focus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();

  await page.goto('/');
  const home = await tabThrough(page, 29); // nav, the write-up links, the four actions, the prompt
  for (const r of home) expect(r.outline, `focus ring on "${r.name}"`).not.toBe('none');
  const homeNames = home.map((r) => r.name);
  for (const n of [
    'Avyakt',
    'Work',
    'About',
    'Fly',
    'Download résumé',
    'Work with me',
    'Fly it yourself',
    'cmd',
  ]) {
    expect(homeNames, n).toContain(n);
  }

  // Keyboard reaches a case study: Tab to the first flagship and press Enter.
  await page.goto('/');
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const href = await page.evaluate(() => document.activeElement?.getAttribute('href') ?? '');
    if (href.startsWith('/work/')) break;
  }
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/work\/[a-z-]+$/);

  await page.goto('/work-with-me');
  const reached = await tabThrough(page, 40);
  for (const r of reached.filter((x) => x.name))
    expect(r.outline, `focus ring on "${r.name}"`).not.toBe('none');
  const names = reached.map((r) => r.name);
  for (const f of ['name', 'email', 'phone', 'need', 'extent', 'timeline', 'budget', 'description']) {
    expect(names, f).toContain(f);
  }
  expect(names).toContain('Send enquiry');
  expect(names).not.toContain('website');
});

test('phone number never appears in page text', async ({ page }) => {
  for (const p of [...PAGES, ...PROJECTS.map((id) => `/work/${id}`)]) {
    await page.goto(p);
    const text = await page.locator('body').innerText();
    expect(text, p).not.toMatch(/(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/);
  }
});

test.describe('responsive and focus regressions (impeccable audit 2026-12-10)', () => {
  test('nothing overflows the viewport at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const p of ['/', '/work', '/work-with-me', '/about', '/work/anchor', '/space']) {
      await page.goto(p);
      const over = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 0.5)
          .map((el) => el.tagName + '.' + el.className),
      );
      expect(over, p).toEqual([]);
    }
  });

  test('the hero does not overflow at 200% text size on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/');
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const right = await page.locator('.title').evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(right).toBe(true);
  });

  test('home and footer links are at least 44px tall', async ({ page }) => {
    await page.goto('/');
    for (const sel of ['.cv a', 'footer dd a', 'header .mark']) {
      for (const box of await page
        .locator(sel)
        .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
        expect(box, sel).toBeGreaterThanOrEqual(44);
      }
    }
  });
});

// Owner 2026-12-13: on a short write-up the sticky facts column slid down over "Next".
test('the facts column never overlaps the next-project link, scrolled to the bottom', async ({ page }) => {
  for (const [w, h] of [
    [1920, 1035],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const id of PROJECTS) {
      await page.goto(`/work/${id}`);
      const next = page.locator('nav.next');
      if ((await next.count()) === 0) continue;
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const facts = await page.locator('dl.facts').boundingBox();
      const nav = await next.boundingBox();
      if (!facts || !nav) throw new Error(`no boxes on ${id}`);
      expect(facts.y + facts.height, `${id} at ${w}x${h}`).toBeLessThanOrEqual(nav.y);
    }
  }
});
