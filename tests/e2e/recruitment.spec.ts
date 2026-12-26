import { expect, test } from '@playwright/test';

const HERO = { name: 'Har Agam Deep Singh', exact: true };

test('the title card says who, what and available for what, inside the first screen', async ({ page }) => {
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [390, 844],
    [360, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const hero = page.getByRole('region', HERO);
    await expect(hero).toContainText('Agentic AI · ML Security · Mechanistic Interpretability');
    await expect(hero).toContainText('B.Tech CSE ’28 · Open to AI/ML internships');
    for (const name of ['Selected work', 'Experience the film'])
      await expect(hero.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
  }
});

test('Selected work lands on the flagships, below the navigation that stays', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('region', HERO).getByRole('link', { name: 'Selected work' }).click();
  await expect(page).toHaveURL(/\/work#tier-flagship$/);
  const nav = await page.locator('header.sticky').boundingBox();
  const heading = await page.locator('#tier-flagship').boundingBox();
  expect(nav?.y).toBe(0);
  expect(heading?.y).toBeGreaterThanOrEqual((nav?.y ?? 0) + (nav?.height ?? 0));
  await expect(page.locator('#tier-flagship')).toBeInViewport();
});

test('Experience the film reaches the stills when the film is off', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Experience the film' }).click();
  await expect(page.locator('#film-journey')).toBeInViewport();
});

test('Experience the film moves the same scroll into Act I', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-film', 'on');
  await page.getByRole('link', { name: 'Experience the film' }).click();
  await expect(page.locator('[data-cap-act="1"]')).toHaveClass(/\bon\b/);
  await expect(page.locator('[data-cap-act="2"]')).not.toHaveClass(/\bon\b/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('Experience the film opens the full-screen player', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    await page.getByRole('link', { name: 'Experience the film' }).tap();
    await expect(page.locator('dialog[data-phone]')).toBeVisible();
  });
});

test('leaving from the sound question cancels the film downloads; Back starts them again', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => localStorage.clear());
  await page.route('**/film/act*.mp4', () => {});
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const link = page.getByRole('link', { name: /Explore my work/ });
  await expect(link).toBeVisible();
  // Hold the navigation, so what stops the download is the choice itself and not the page unloading.
  await link.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
  const stopped = page.waitForEvent('requestfailed', (r) => r.url().endsWith('act1.mp4'));
  await link.click();
  await stopped;
  await expect(page.locator('html')).toHaveAttribute('data-film', 'on');
  const again = page.waitForRequest('**/film/act1.mp4');
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await again;
});

test('the résumé selector works by keyboard: open, move through, Escape, leave', async ({ page }) => {
  await page.goto('/about');
  const menu = page.locator('details[data-resume]');
  const trigger = menu.locator('summary');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: /Generative AI & Agents/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: /ML & AI Security/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(menu).not.toHaveAttribute('open');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  await expect(menu).not.toHaveAttribute('open');
});

test('the résumé list opens over the film title card and can be clicked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-film', 'on');
  await page.locator('details[data-resume] summary').click();
  const link = page.locator('details[data-resume] a').last();
  await link.click({ trial: true });
  await page.mouse.click(300, 400);
  await expect(page.locator('details[data-resume]')).not.toHaveAttribute('open');
});

test('navigation stays on content pages, and only there', async ({ page }) => {
  for (const path of ['/work', '/about', '/work/anchor', '/work-with-me']) {
    await page.goto(path);
    await page.evaluate(() => scrollTo(0, 900));
    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }),
    ).toBeInViewport();
  }
  for (const path of ['/', '/fly']) {
    await page.goto(path);
    await expect(page.locator('header.sticky')).toHaveCount(0);
  }
});

test('Contact reaches the owner without a budget, and keeps the freelance form', async ({ page }) => {
  await page.goto('/work-with-me');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("Let's build something together.");
  const hiring = page.locator('#hiring');
  await expect(hiring).toContainText('internships, research collaborations and engineering opportunities');
  await expect(hiring.locator('input, select, textarea')).toHaveCount(0);
  for (const href of ['mailto:', 'linkedin.com', 'github.com', 'resume-genai', 'resume-mlsec'])
    await expect(hiring.locator(`a[href*="${href}"]`).first()).toBeVisible();
  await expect(page.locator('#freelance form[data-hire-form]')).toBeVisible();
});
