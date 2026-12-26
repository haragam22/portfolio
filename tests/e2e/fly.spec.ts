// /fly (spec §5.3): pick a world, it loads with progress, the camera glides project to project, a
// screen opens the same write-up drawer as the film, and browsers without WebGL 2 keep the stills.
import { devices, expect, test } from '@playwright/test';

// One test at a time: each runs WebGL in software (SwiftShader), and seven at once starve every other
// worker's CPU (home.spec page loads then time out).
test.describe.configure({ timeout: 120_000, mode: 'default' });
// These interaction checks use a modest software-rendering surface; responsive specs cover full-size layouts.
test.use({ viewport: { width: 800, height: 500 } });

test('the picker lists three worlds with their download size', async ({ page }) => {
  await page.goto('/fly');
  const worlds = page.locator('[data-world]');
  await expect(worlds).toHaveCount(3);
  for (const t of await worlds.allTextContents()) expect(t).toMatch(/\d+(\.\d)? MB/);
});

test('a world loads, glides to each project and opens its write-up; Esc returns focus', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/fly');
  await page.locator('[data-world="2"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 90_000 });
  await expect(page.locator('[data-fly-status]')).toContainText('3 projects');
  await page.locator('[data-fly-next]').click();
  await expect(page.locator('[data-fly-status]')).toHaveText('Project 1 of 3.');
  const read = page.locator('[data-fly-open]');
  await expect(read).toBeVisible();
  await read.click();
  await expect(page.locator('dialog[data-drawer]')).toBeVisible();
  await expect(page.locator('dialog[data-drawer] [data-drawer-title]')).toHaveText('Karigar');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[data-drawer]')).toBeHidden();
  await expect(read).toBeFocused();
  expect(errors).toEqual([]);
});

test('N on the keyboard moves on, and the screen in view is a target for Enter', async ({ page }) => {
  await page.goto('/fly');
  await page.locator('[data-world="1"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 90_000 });
  await page.locator('[data-fly-canvas]').focus();
  await page.keyboard.press('n');
  await expect(page.locator('[data-fly-status]')).toHaveText('Project 1 of 3.');
  await page.waitForTimeout(2600); // the glide
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog[data-drawer]')).toBeVisible();
  await expect(page.locator('dialog[data-drawer] [data-drawer-title]')).toHaveText('DEEPSIGHT');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-fly-canvas]')).toBeFocused();
});

test('the pointer over a screen marks it as the target', async ({ page }) => {
  await page.goto('/fly');
  await page.locator('[data-world="1"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 90_000 });
  await page.locator('[data-fly-next]').click();
  await page.waitForTimeout(2600);
  const box = await page.locator('[data-fly-canvas]').boundingBox();
  if (!box) throw new Error('no canvas');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.4);
  await expect(page.locator('[data-fly-canvas]')).toHaveAttribute('data-hover', 'deepsight');
});

test('Back to the worlds frees the world and returns focus to its button', async ({ page }) => {
  await page.goto('/fly');
  const one = page.locator('[data-world="1"]');
  await one.click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 90_000 });
  await page.locator('[data-fly-back]').click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'pick');
  await expect(one).toBeFocused();
});

test('a world left behind no longer answers the pointer', async ({ page }) => {
  await page.goto('/fly');
  await page.locator('[data-world="1"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 90_000 });
  await page.locator('[data-fly-next]').click();
  await page.waitForTimeout(2600);
  const canvas = page.locator('[data-fly-canvas]');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('no canvas');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.4);
  await expect(canvas).toHaveAttribute('data-hover', 'deepsight');
  await page.locator('[data-fly-back]').click();
  await page.locator('[data-world="2"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 90_000 });
  // The top of Act II's opening view is sky: no screen there, in this world or (stale) the last.
  await page.mouse.click(box.x + box.width / 2, box.y + 10);
  await page.waitForTimeout(300);
  await expect(page.locator('dialog[data-drawer]')).toBeHidden();
});

test('without WebGL 2 the stills stay and a note says why', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      id: string,
      ...rest: unknown[]
    ) {
      if (id === 'webgl2') return null;
      return (orig as (...a: unknown[]) => unknown).call(this, id, ...rest);
    } as typeof orig;
  });
  await page.goto('/fly');
  await expect(page.locator('[data-fly-note]')).toContainText('WebGL 2');
  await expect(page.locator('[data-fly-picker]')).toBeHidden();
  await expect(page.locator('[data-stills] [data-act]')).toHaveCount(3);
});

test('a world that fails to load says so and offers the worlds again', async ({ page }) => {
  await page.route('**/fly/act3/world.glb', (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto('/fly');
  await page.locator('[data-world="3"]').click();
  await expect(page.locator('[data-fly-status]')).toContainText('could not load');
  await expect(page.locator('[data-fly-picker]')).toBeVisible();
});

// Pixel 7 emulation without its browser choice (this file runs in the Chromium project).
const pixel = (() => {
  const d: Record<string, unknown> = { ...devices['Pixel 7'] };
  delete d.defaultBrowserType;
  return d;
})();

test.describe('touch (Pixel 7)', () => {
  // 1x pixels: the tests draw WebGL in software, which at the phone's 2.6x is too slow for the
  // frame probe (the next test is about exactly that).
  test.use({ ...pixel, deviceScaleFactor: 1 });

  test('the left stick flies, and a tap on a screen opens its write-up', async ({ page }) => {
    // The page's clock is the test's: software WebGL draws a frame in about half a second, so with
    // the real clock the frame probe (rightly) sends this "phone" to the stills; the next test
    // covers that. Here every frame takes 16 ms of page time.
    test.setTimeout(240_000);
    await page.clock.install();
    const run = (ms: number) => page.clock.runFor(ms);
    await page.goto('/fly');
    await page.locator('[data-world="1"]').click();
    await expect(async () => {
      await run(100);
      await expect(page.locator('html')).toHaveAttribute('data-fly', 'on', { timeout: 100 });
    }).toPass({ timeout: 90_000 });
    for (let i = 0; i < 45; i++) await run(16); // the frame probe (40 frames)
    await expect(page.locator('html')).toHaveAttribute('data-fly', 'on');
    const stick = page.locator('[data-fly-stick]');
    await expect(stick).toBeVisible();
    const canvas = page.locator('[data-fly-canvas]');
    const before = await canvas.screenshot();
    // A real touch (CDP), so the stick gets touch pointer events with capture.
    const cdp = await page.context().newCDPSession(page);
    const s = await stick.boundingBox();
    if (!s) throw new Error('no stick');
    const cx = s.x + s.width / 2;
    const cy = s.y + s.height / 2;
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: cx, y, id: 1 }],
      });
    await touch('touchStart', cy);
    await touch('touchMove', cy - s.height / 2);
    for (let i = 0; i < 10; i++) await run(16);
    await touch('touchEnd', cy);
    await cdp.detach();
    expect(Buffer.compare(before, await canvas.screenshot())).not.toBe(0);

    await page.locator('[data-fly-next]').click();
    await expect(page.locator('[data-fly-status]')).toHaveText('Project 1 of 3.');
    await run(50); // reduced motion (the config's default): the move to the project is a cut
    const c = await canvas.boundingBox();
    if (!c) throw new Error('no canvas');
    await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2);
    await run(100);
    await expect(page.locator('dialog[data-drawer]')).toBeVisible();
  });

  test('a phone too slow to hold the frame rate gets the stills and says why', async ({ page }) => {
    // Limit delivered frames directly. CPU throttling alone can leave GPU frame cadence unchanged.
    await page.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) =>
        frame(() => setTimeout(() => callback(performance.now()), 55));
    });
    await page.goto('/fly');
    await page.locator('[data-world="1"]').click();
    await expect(page.locator('[data-fly-note]')).toContainText('stills', { timeout: 110_000 });
    await expect(page.locator('html')).toHaveAttribute('data-fly', 'pick');
  });
});
