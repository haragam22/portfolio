import { expect, test } from '@playwright/test';

const ARTICLE = 'main a[href*="what-if-a-portfolio-was-a-film-cd112717a403"]';

test('Avyakt has a case study under Research, about the site that ships', async ({ page }) => {
  await page.goto('/work');
  await page.locator('[data-tier="research"] a[href="/work/avyakt"]').click();
  await expect(page.locator('main h1')).toHaveText('Avyakt');
  await expect(page.locator('main')).toContainText('Web Audio');
  await expect(page.locator('main')).not.toContainText(/embedding|provenance|poison/i);
  await expect(page.locator(ARTICLE)).toBeVisible();
});

test('the credits close with the making of the film, after the thanks and photos', async ({ page }) => {
  await page.goto('/');
  const behind = page.locator('[data-credits] [data-behind]');
  await expect(behind).toContainText('The Making of Avyakt');
  await expect(behind.getByRole('link', { name: 'Read the article' })).toHaveAttribute('href', /medium\.com/);
  await expect(behind.getByRole('link', { name: 'Explore the technical case study' })).toHaveAttribute(
    'href',
    '/work/avyakt',
  );
  await expect(behind.getByRole('link', { name: 'View the source' })).toHaveAttribute(
    'href',
    'https://github.com/haragam22/portfolio',
  );
  expect(await behind.evaluate((e) => e.nextElementSibling === null)).toBe(true);
});

test('About lists the article', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator(ARTICLE)).toHaveText('What If a Portfolio Was a Film?');
});
