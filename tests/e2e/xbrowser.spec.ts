// Cross-browser smoke: runs in Chromium, Firefox and WebKit (playwright.config projects).
// The pages render, the CSP holds, and the form validates, in every engine.
import { expect, test } from '@playwright/test';
import { LISTED } from '../../src/data/directory';

test('home renders the acts and the actions', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Har Agam Deep Singh');
  await expect(page.locator('[data-act] h2 .act-title')).toHaveText(['Builds', 'Agents', 'Security']);
  await expect(page.locator('[data-actions]').getByRole('link', { name: 'Download résumé' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('directory and form validation', async ({ page }) => {
  await page.goto('/work');
  await expect(page.locator('[data-dir-list] li')).toHaveCount(10 + LISTED.length);
  await page.goto('/work-with-me');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByText(/enter your name|name/i).first()).toBeVisible();
});

test.describe('the film, with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 810 } });

  test('plays, lands on a chapter and opens its write-up', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'on');
    await expect
      .poll(() => page.locator('video[data-act-video="1"]').evaluate((v: HTMLVideoElement) => v.readyState), {
        timeout: 20_000,
      })
      .toBeGreaterThanOrEqual(2);
    await page.locator('[data-chapter="sonicscript"]').click();
    await expect(page.locator('[data-brief] h2')).toHaveText('SonicScript', { timeout: 20_000 });
    await expect(page.locator('[data-brief]')).toHaveClass(/on/, { timeout: 20_000 });
    await page.locator('[data-brief] [data-read]').click();
    await expect(page.locator('dialog[data-drawer]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[data-drawer]')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
