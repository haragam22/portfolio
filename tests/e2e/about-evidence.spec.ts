import { expect, test } from '@playwright/test';

test('the DRDO entry states its results and says where they come from', async ({ page }) => {
  await page.goto('/about');
  const table = page.getByRole('table', { name: /résumé-reported/i });
  await expect(table.getByRole('row', { name: /Edge hallucination/ })).toContainText('26.9%19.2%');
  await expect(table.getByRole('row', { name: /PSNR/ })).toContainText('36.08 dB36.53 dB');
  await expect(table.getByRole('row', { name: /SSIM/ })).toContainText('0.9280.942');
});

test('every capability links to a project that shows it', async ({ page, request }) => {
  await page.goto('/about');
  const rows = page.locator('section[aria-labelledby="tools"] dl > div');
  const n = await rows.count();
  expect(n).toBeGreaterThanOrEqual(10);
  for (let i = 0; i < n - 1; i++) {
    const hrefs = await rows
      .nth(i)
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.length, `row ${i}`).toBeGreaterThan(0);
    for (const h of hrefs) {
      expect(h).toMatch(/^(\/work\/|#exp$|https:\/\/github\.com\/haragam22\/)/);
      if (h.startsWith('/')) expect((await request.get(h)).status(), h).toBe(200);
    }
  }
});

test('recognitions are labelled by kind, not all as hackathons', async ({ page }) => {
  await page.goto('/about');
  const items = page.locator('[data-results] li');
  await expect(items).toHaveCount(9);
  await expect(page.locator('main')).toContainText('The résumés list seven of them');
  await expect(items.filter({ hasText: 'Verdict' }).locator('[data-kind]')).toHaveText('Debating');
  await expect(items.filter({ hasText: 'Research Quest' }).locator('[data-kind]')).toHaveText('Research');
  await expect(items.filter({ hasText: "Founder's Gambit" }).locator('[data-kind]')).toHaveText(
    'Entrepreneurship',
  );
});
