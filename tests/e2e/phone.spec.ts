// The phone film (F3b, spec §5.7): a 4:3 chapter player. Each step plays forward to the next stop and
// holds; the card sits below the picture; the write-up opens full width. Since 2026-12-13 (owner) it
// lives in a full-screen "View in 3D" mode with the controls at the bottom; the phone home is the
// normal page.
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

/** The phone home: wait for the player to be set up, then open the full-screen 3D mode. */
const open3d = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
  await page.getByRole('button', { name: 'View in 3D' }).click();
  await expect(page.locator('[data-phone]')).toBeVisible();
};

for (const [name, d] of Object.entries(phones)) {
  test.describe(name, () => {
    test.use({ ...d, reducedMotion: 'no-preference' });
    test.describe.configure({ timeout: 90_000 });

    test('the chapter player replaces the scrubbed film, the card below the picture', async ({ page }) => {
      await open3d(page);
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
      await open3d(page);
      await page.locator('[data-phone-next]').click();
      await expect.poll(() => paused(page)).toBe(false);
      await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT', { timeout: 30_000 });
      await expect.poll(() => paused(page)).toBe(true);
    });

    test('Next again while playing goes on to the following stop; Previous cuts back', async ({ page }) => {
      await open3d(page);
      await page.locator('[data-phone-next]').click();
      // "While playing": a tap during loading is deliberately ignored (see the loading test below),
      // so the second Next waits until the first leg is actually playing.
      await expect(page.locator('[data-phone]')).toHaveAttribute('data-playing', '1', { timeout: 40_000 });
      await page.locator('[data-phone-next]').click();
      await expect(page.locator('[data-phone-card] h2')).toHaveText('Jal Drishti', { timeout: 40_000 });
      await page.locator('[data-phone-prev]').click();
      await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT');
      await expect.poll(() => paused(page)).toBe(true);
    });

    test('the chapter list jumps to a project; its write-up opens full width; Esc returns focus', async ({
      page,
    }) => {
      await open3d(page);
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
      await open3d(page);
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

  test('landscape phones get the 3D mode too: picture and controls within the screen', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await open3d(page);
    const p = await page.locator('[data-phone-picture]').boundingBox();
    expect(p?.height ?? 999).toBeLessThanOrEqual(390);
    await expect(page.locator('[data-phone-next]')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('first paint is not slowed by film files: Act I video only after load, other posters only when needed', async ({
    page,
  }) => {
    const seen: { url: string }[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/film/phone/')) seen.push({ url: r.url() });
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    await expect.poll(() => seen.some((s) => s.url.endsWith('/film/phone/act1.mp4'))).toBe(true);
    // Measured in the page (resource start vs the load event), not by when the test hears "load".
    const early = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return performance
        .getEntriesByType('resource')
        .filter((e) => e.name.endsWith('.mp4') && e.startTime < nav.loadEventStart)
        .map((e) => e.name);
    });
    expect(early).toEqual([]);
    expect(seen.map((s) => s.url).filter((u) => /act[23]-poster/.test(u))).toEqual([]);
  });

  test('the phone player has the same Sound switch, off until pressed', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await open3d(page);
    const btn = page.locator('[data-phone] [data-sound-switch]');
    await expect(btn).toHaveText('Music: off');
    expect(audio).toEqual([]);
    await btn.tap();
    await expect(btn).toHaveText('Music: on');
    await expect.poll(() => audio).toContain('/audio/act1.flac');
    await expect(page.locator('[data-phone] [data-now-playing]')).toContainText('Original adaptive score');
    await expect(page.locator('[data-phone] [data-now-playing]').locator('.np-credit')).toHaveCSS(
      'font-size',
      '20px',
    );
  });

  test('a phone act that will not load leaves the stills, without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/film/phone/act1.mp4', (r) => r.fulfill({ status: 404, body: '' }));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'off');
    await expect(page.locator('[data-phone]')).toBeHidden();
    await expect(page.getByRole('button', { name: 'View in 3D' })).toBeHidden();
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

  test('the phone home is the normal page: projects visible, View in 3D under the title, film closed', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    const launch = page.getByRole('button', { name: 'View in 3D' });
    await expect(launch).toBeVisible();
    const t = await page.locator('.title').boundingBox();
    const l = await launch.boundingBox();
    expect((l?.y ?? 0) + 1).toBeGreaterThanOrEqual((t?.y ?? 0) + (t?.height ?? 0) - 1);
    await expect(page.locator('[data-phone]')).toBeHidden();
    await expect(page.locator('[data-stills]')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download résumé' }).first()).toBeAttached();
    for (const w of [360, 390, 430]) {
      await page.setViewportSize({ width: w, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(w)).toBe(
        true,
      );
    }
  });

  test('View in 3D covers the screen with the controls at the bottom and locks the page behind', async ({
    page,
  }) => {
    await open3d(page);
    const vp = page.viewportSize() ?? { width: 0, height: 0 };
    const box = await page.locator('[data-phone]').boundingBox();
    expect(box?.x).toBe(0);
    expect(box?.y).toBe(0);
    expect(box?.width).toBeCloseTo(vp.width, 0);
    expect(box?.height).toBeCloseTo(vp.height, 0);
    const controls = await page.locator('[data-phone] .controls').boundingBox();
    expect((controls?.y ?? 0) + (controls?.height ?? 0)).toBeGreaterThan(vp.height - 120);
    await expect(page.locator('[data-phone-next]')).toBeInViewport({ ratio: 1 });
    const y = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => scrollY)).toBe(y);
  });

  test('Close and the Back button both leave 3D mode where the visitor was', async ({ page }) => {
    await open3d(page);
    await page.getByRole('button', { name: 'Close the 3D film' }).click();
    await expect(page.locator('[data-phone]')).toBeHidden();
    await expect(page.getByRole('button', { name: 'View in 3D' })).toBeFocused();
    await page.evaluate(() => scrollTo(0, 400));
    const y = await page.evaluate(() => scrollY);
    await page.getByRole('button', { name: 'View in 3D' }).click();
    await expect(page.locator('[data-phone]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-phone]')).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThanOrEqual(2);
  });

  test('controls answer the first tap: no double-tap zoom wait, 44 px targets', async ({ page }) => {
    await open3d(page);
    for (const sel of [
      '[data-phone-prev]',
      '[data-phone-next]',
      '[data-phone] [data-sound-switch]',
      '[data-phone-chapters]',
      '[data-phone-close]',
    ]) {
      const el = page.locator(sel);
      expect(await el.evaluate((e) => getComputedStyle(e).touchAction), sel).toBe('manipulation');
      const b = await el.boundingBox();
      expect(b?.height ?? 0, sel).toBeGreaterThanOrEqual(44);
    }
    await page.locator('[data-phone-next]').tap();
    await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT', { timeout: 30_000 });
  });

  test('a second tap while the act is still loading is not a second step', async ({ page }) => {
    await page.route('**/film/phone/act1.mp4', async (r) => {
      await new Promise((res) => setTimeout(res, 2500));
      await r.continue();
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
    await page.getByRole('button', { name: 'View in 3D' }).click();
    const next = page.locator('[data-phone-next]');
    await next.tap();
    await expect(page.locator('[data-phone]')).toHaveAttribute('data-loading', '1');
    await next.tap();
    await expect(page.locator('[data-phone-card] h2')).toHaveText('DEEPSIGHT', { timeout: 30_000 });
    await expect(page.locator('[data-phone]')).not.toHaveAttribute('data-loading', '1');
    expect(await paused(page)).toBe(true);
  });

  test('in 3D all three acts play from memory, so a step never waits on the network', async ({ page }) => {
    await open3d(page);
    for (const n of [1, 2, 3])
      await expect
        .poll(
          () =>
            page
              .locator(`[data-phone] video >> nth=${n - 1}`)
              .evaluate((v: HTMLVideoElement) => v.currentSrc),
          {
            timeout: 30_000,
          },
        )
        .toMatch(/^blob:/);
  });

  test.describe('first time in 3D', () => {
    test.use({ storageState: { cookies: [], origins: [] } });
    test('View in 3D asks about sound and downloads all three acts meanwhile', async ({ page }) => {
      const asked: string[] = [];
      page.on('request', (r) => asked.push(new URL(r.url()).pathname));
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-film', 'phone');
      // The normal phone page is not interrupted: the question waits for View in 3D.
      await expect(page.locator('dialog[data-sound-gate]')).toBeHidden();
      await page.getByRole('button', { name: 'View in 3D' }).click();
      const gate = page.locator('dialog[data-sound-gate]');
      await expect(gate).toBeVisible();
      for (const n of [1, 2, 3]) await expect.poll(() => asked).toContain(`/film/phone/act${n}.mp4`);
      await gate.getByRole('button', { name: 'Enter with sound' }).tap();
      await expect(gate).toBeHidden();
      await expect(page.locator('[data-phone]')).toBeVisible();
      await expect.poll(() => asked).toContain('/audio/act1.flac');
      await expect(page.locator('[data-phone] [data-sound-switch]')).toHaveText('Music: on');
    });
  });

  test('Roll the credits leaves 3D mode and starts at the credits, the name first (owner 2026-12-13)', async ({
    page,
  }) => {
    await open3d(page);
    await page.locator('[data-phone-chapters]').selectOption('end');
    const roll = page.getByRole('link', { name: 'Roll the credits' });
    await expect(roll).toBeVisible({ timeout: 30_000 });
    await roll.click();
    await expect(page.locator('[data-phone]')).toBeHidden();
    const name = page.locator('#credits-h');
    await expect(name).toBeFocused();
    // The name sits at the top of the screen: no project stills above it in view.
    await expect.poll(async () => (await name.boundingBox())?.y ?? -1).toBeGreaterThanOrEqual(0);
    await expect.poll(async () => (await name.boundingBox())?.y ?? 999).toBeLessThan(120);
    await page.waitForTimeout(600); // a late history.back() must not undo the jump
    expect((await name.boundingBox())?.y ?? 999).toBeLessThan(120);
    await expect(page.locator('[data-stills] li').last()).not.toBeInViewport();
  });

  test('closing 3D mode hushes the music', async ({ page }) => {
    await open3d(page);
    await page.locator('[data-phone] [data-sound-switch]').tap();
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'on');
    await page.getByRole('button', { name: 'Close the 3D film' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'hushed');
  });
});
