// The owner's mobile release checklist (2026-12-13), the items no other spec covers. Covered elsewhere:
// widths and tap sizes (responsive.spec.ts), sound after a gesture and the full-screen mode
// (phone.spec.ts), video and WebGL fallbacks (phone.spec.ts, film.spec.ts, fly.spec.ts).
import { devices, expect, test, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';

const phone: Record<string, unknown> = { ...devices['Pixel 7'] };
delete phone.defaultBrowserType;
test.use({ ...phone, reducedMotion: 'no-preference' });

const WRITTEN = readdirSync('content/projects')
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''));

const open3d = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
  await page.getByRole('button', { name: 'View in 3D' }).click();
  await expect(page.locator('[data-phone]')).toBeVisible();
};
const card = (page: Page) => page.locator('[data-phone-card] h2');

test('every write-up fits a 360 px phone, tables included', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const id of WRITTEN) {
    await page.goto(`/work/${id}`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over, id).toBeLessThanOrEqual(0);
  }
});

test('the résumé and the work list are reachable without opening the film', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-phone]')).toBeHidden();
  await expect(page.getByRole('banner').locator('summary')).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Work', exact: true }).first()).toBeInViewport();
});

test('a vertical swipe on the picture never changes the scene', async ({ page }) => {
  await open3d(page);
  const pic = page.locator('[data-phone-picture]');
  const b = await pic.boundingBox();
  if (!b) throw new Error('no picture');
  const at = (x: number, y: number) => ({ clientX: x, clientY: y, pointerId: 1, isPrimary: true });
  await pic.dispatchEvent('pointerdown', at(b.x + b.width / 2, b.y + 20));
  await pic.dispatchEvent('pointerup', at(b.x + b.width / 2 + 30, b.y + b.height - 10));
  await page.waitForTimeout(400);
  await expect(card(page)).toHaveText('Builds');
});

test('turning the phone and the address bar resizing keep the controls on screen', async ({ page }) => {
  await open3d(page);
  const next = page.locator('[data-phone-next]');
  for (const [w, h] of [
    [412, 915],
    [412, 855],
    [915, 412],
    [915, 352],
    [412, 915],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    await expect(next, `${w}x${h}`).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-phone-chapters]'), `${w}x${h}`).toBeInViewport({ ratio: 1 });
  }
});

test('coming back from a write-up keeps the scene and the film open', async ({ page }) => {
  await open3d(page);
  await page.locator('[data-phone-chapters]').selectOption('horizon');
  await expect(card(page)).toHaveText('HORIZON', { timeout: 30_000 });
  await page.locator('[data-phone-card] [data-phone-read]').click();
  await expect(page.locator('dialog[data-drawer]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[data-drawer]')).toBeHidden();
  await expect(page.locator('[data-phone]')).toBeVisible();
  await expect(card(page)).toHaveText('HORIZON');
});

// Runs in the chromium project only (playwright.config.ts): throttling uses the DevTools Protocol.
test('a mid-range Android on mobile data: the first tap answers at once and the film arrives', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await open3d(page);
  // Start at the browser's touch timestamp. A throttled locator round trip can
  // exceed 500 ms even when the feedback is already in the DOM.
  const probe = await page.locator('[data-phone-next]').evaluateHandle((next) => {
    const dialog = next.closest<HTMLElement>('[data-phone]');
    if (!dialog) throw Error('Missing phone player');
    const ready = () => dialog.dataset.loading === '1' || dialog.dataset.playing === '1';
    if (ready()) throw Error('Phone already active before the first tap');
    const result = new Promise<{ responded: boolean; elapsed: number }>((resolve) => {
      next.addEventListener(
        'touchstart',
        (event) => {
          const start = event.timeStamp;
          const observer = new MutationObserver(() => {
            if (!ready()) return;
            observer.disconnect();
            clearTimeout(deadline);
            resolve({ responded: true, elapsed: performance.now() - start });
          });
          const deadline = setTimeout(() => {
            observer.disconnect();
            resolve({ responded: false, elapsed: performance.now() - start });
          }, 500);
          observer.observe(dialog, { attributes: true, attributeFilter: ['data-loading', 'data-playing'] });
        },
        { once: true, capture: true },
      );
    });
    return { result };
  });
  await page.locator('[data-phone-next]').tap();
  const feedback = await probe.evaluate((p) => p.result);
  await probe.dispose();
  expect(feedback.responded).toBe(true);
  expect(feedback.elapsed).toBeLessThanOrEqual(500);
  await expect(card(page)).toHaveText('DEEPSIGHT', { timeout: 90_000 });
});
