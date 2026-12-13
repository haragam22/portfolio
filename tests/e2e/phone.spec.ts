// The phone film (F3b, spec §5.7): a 4:3 chapter player. Each step plays forward to the next stop and
// holds; the card sits below the picture; the write-up opens full width.
import { devices, expect, test, type Page } from '@playwright/test';

/** A device's emulation settings without its browser choice (these run in the Chromium project). */
const emulate = (name: string) => {
  const d: Record<string, unknown> = { ...devices[name] };
  delete d.defaultBrowserType;
  return d;
};
const phones = { 'Pixel 7': emulate('Pixel 7'), 'iPhone 13': emulate('iPhone 13') };

const paused = (page: Page) =>
  page.evaluate(() => {
    const v = [...document.querySelectorAll<HTMLVideoElement>('[data-phone] video')].find((x) => !x.hidden);
    return v ? v.paused : null;
  });

for (const [name, d] of Object.entries(phones)) {
  test.describe(name, () => {
    test.use({ ...d, reducedMotion: 'no-preference' });
    test.describe.configure({ timeout: 90_000 });

    test('the chapter player replaces the scrubbed film, the card below the picture', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
      const pic = page.locator('[data-phone-picture]');
      const card = page.locator('[data-phone-card]');
      await expect(pic).toBeVisible();
      const p = await pic.boundingBox();
      const c = await card.boundingBox();
      if (!p || !c) throw new Error('no boxes');
      expect(p.width / p.height).toBeCloseTo(4 / 3, 1);
      expect(c.y).toBeGreaterThanOrEqual(p.y + p.height - 1);
      await expect(card.locator('h2')).toHaveText('Builds');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });

    test('Next plays to the next project and holds there', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
      await page.locator('[data-phone-next]').click();
      await expect.poll(() => paused(page)).toBe(false);
      await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT', { timeout: 30_000 });
      await expect.poll(() => paused(page)).toBe(true);
    });

    test('Next again while playing goes on to the following stop; Previous cuts back', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
      await page.locator('[data-phone-next]').click();
      await page.locator('[data-phone-next]').click();
      await expect(page.locator('[data-phone-card] h2')).toHaveText('Jal Drishti', { timeout: 40_000 });
      await page.locator('[data-phone-prev]').click();
      await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT');
      await expect.poll(() => paused(page)).toBe(true);
    });

    test('the chapter list jumps to a project; its write-up opens full width; Esc returns focus', async ({
      page,
    }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
      await page.locator('[data-phone-chapters]').selectOption('anchor');
      await expect(page.locator('[data-phone-card] h2')).toHaveText('Anchor', { timeout: 30_000 });
      const read = page.locator('[data-phone-card] [data-phone-read]');
      await read.click();
      const dlg = page.locator('dialog[data-drawer]');
      await expect(dlg).toBeVisible();
      const w = await dlg.boundingBox();
      const vw = page.viewportSize()?.width ?? 0;
      expect(w?.width ?? 0).toBeGreaterThanOrEqual(vw - 2);
      await page.keyboard.press('Escape');
      await expect(read).toBeFocused();
    });

    test('a swipe left on the picture steps forward', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
      const pic = page.locator('[data-phone-picture]');
      const b = await pic.boundingBox();
      if (!b) throw new Error('no picture');
      await pic.dispatchEvent('pointerdown', {
        clientX: b.x + b.width * 0.8,
        clientY: b.y + 40,
        pointerId: 1,
        isPrimary: true,
      });
      await pic.dispatchEvent('pointerup', {
        clientX: b.x + b.width * 0.2,
        clientY: b.y + 44,
        pointerId: 1,
        isPrimary: true,
      });
      await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT', { timeout: 30_000 });
    });
  });
}

test.describe('phone, edges', () => {
  test.use({ ...emulate('Pixel 7'), reducedMotion: 'no-preference' });

  test('landscape phones get the chapter player too, picture within the screen height', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    const p = await page.locator('[data-phone-picture]').boundingBox();
    expect(p?.height ?? 999).toBeLessThanOrEqual(390 * 0.72);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('first paint is not slowed by film files: Act I video only after load, other posters only when needed', async ({
    page,
  }) => {
    const seen: { url: string; afterLoad: boolean }[] = [];
    let loaded = false;
    page.on('load', () => (loaded = true));
    page.on('request', (r) => {
      if (r.url().includes('/film/phone/')) seen.push({ url: r.url(), afterLoad: loaded });
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    await expect.poll(() => seen.some((s) => s.url.endsWith('/film/phone/act1.mp4'))).toBe(true);
    for (const s of seen) if (s.url.endsWith('.mp4')) expect(s.afterLoad, s.url).toBe(true);
    expect(seen.map((s) => s.url).filter((u) => /act[23]-poster/.test(u))).toEqual([]);
  });

  test('the phone player has the same Sound switch, off until pressed', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    const btn = page.locator('[data-phone] [data-sound-switch]');
    await expect(btn).toHaveText('Music');
    expect(audio).toEqual([]);
    await btn.tap();
    await expect(btn).toHaveText('Mute');
    await expect.poll(() => audio).toContain('/audio/act1.flac');
    await expect(page.locator('[data-phone] [data-now-playing]')).toContainText('Score by SonicScript');
  });

  test('a phone act that will not load leaves the stills, without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/film/phone/act1.mp4', (r) => r.fulfill({ status: 404, body: '' }));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'off');
    await expect(page.locator('[data-phone]')).toBeHidden();
    await expect(page.locator('[data-stills]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('reduced motion keeps the stills and loads no video', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'off');
    expect(asked.some((u) => u.endsWith('.mp4'))).toBe(false);
  });
});
