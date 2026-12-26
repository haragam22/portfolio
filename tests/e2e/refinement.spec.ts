import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    scoreEvents: string[];
  }
}

test('selected work is accessible while all film downloads are stalled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => localStorage.clear());
  await page.route('**/*.mp4', () => {});
  const audio: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/audio/')) audio.push(r.url());
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const gate = page.locator('[data-sound-gate]');
  await expect(gate).toContainText('B.Tech CSE ’28 · Open to AI/ML internships');
  await gate.getByRole('link', { name: /Explore my work/ }).click();
  await expect(page).toHaveURL(/\/work$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Work' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('avyakt-sound'))).toBeNull();
  expect(audio).toEqual([]);
});

test('recruitment and evaluation evidence are explicit', async ({ page }) => {
  await page.goto('/work-with-me');
  await expect(page.getByRole('link', { name: 'Email about a role' })).toHaveAttribute(
    'href',
    /^mailto:.*subject=/,
  );
  await page.goto('/work/anchor');
  await expect(page.getByRole('table').first()).toContainText('20/200');
  await page.goto('/work/horizon');
  await expect(page.locator('main')).toContainText('20-minute forecast horizon');
  await page.goto('/work/crescendo-defence');
  await expect(page.locator('main')).toContainText('Calibration is pending');
});

test('the actual score crossfades across forward and reverse chapters and stops after navigation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const events: string[] = [];
    window.scoreEvents = events;
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const type = this.loop ? 'loop' : 'sweep';
      events.push('start-' + type);
      this.addEventListener('ended', () => events.push('end-' + type), { once: true });
      original.apply(this, args);
    };
  });
  await page.goto('/');
  const events = () => page.evaluate(() => window.scoreEvents);
  await page.locator('[data-sound-switch]').first().click();
  await expect.poll(async () => (await events()).includes('start-loop')).toBe(true);
  for (const id of ['anchor', 'karigar', 'deepsight', 'anchor']) {
    await page.locator('[data-chapter="' + id + '"]').click();
    await expect(page.locator('[data-chapter="' + id + '"]')).toHaveAttribute('aria-current', 'true');
  }
  await expect
    .poll(async () => {
      const e = await events();
      return e.filter((x) => x === 'start-loop').length - e.filter((x) => x === 'end-loop').length;
    })
    .toBe(1);
  await expect
    .poll(async () => {
      const e = await events();
      return e.filter((x) => x === 'start-sweep').length - e.filter((x) => x === 'end-sweep').length;
    })
    .toBe(0);
  expect((await events()).filter((x) => x === 'start-sweep').length).toBeGreaterThan(1);
  await page.goto('/work');
  expect(await events()).toEqual([]);
});

test('leaving during a pending cue aborts its request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/audio/opening.flac', () => {});
  await page.goto('/');
  const pending = page.waitForRequest('**/audio/opening.flac');
  await page.locator('[data-sound-switch]').first().click();
  await pending;
  const aborted = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/audio/opening.flac'));
  await page.goto('/work');
  expect((await aborted).failure()).toBeTruthy();
});

test('fading cards leave keyboard and pointer navigation together', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('[data-chapter="karigar"]').click();
  await expect(page.locator('[data-brief].on h2')).toHaveText('Karigar');
  await page.locator('[data-chapter="anchor"]').click();
  await expect(page.locator('[data-brief]:not(.on)')).toHaveAttribute('inert', '');
  await expect(page.locator('[data-brief].on h2')).toHaveText('Anchor');
});
