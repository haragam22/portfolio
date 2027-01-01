// Records the real site for the "Beyond the film" shots, one PNG per film frame (24 fps).
// The page runs on a stepped clock: each step advances the site's own timers and animation frames by
// 1/24 s, then the browser is photographed. Input is real keyboard, wheel and pointer events. Nothing is
// drawn by this script, so a slow laptop gives the same footage as a fast one.
//
//   npm run build && node trailer/scripts/capture.mjs [fly|terminal|case|work ...]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const FPS = 24;
const PORT = Number(process.env.PORT ?? 4391);
const BASE = `http://localhost:${PORT}`;
const OUT = resolve('trailer/captures');
const wanted = process.argv.slice(2);

/** A page whose picture is always 1920 px wide and 2.39:1; a smaller `width` makes the page larger. */
async function open(browser, width, height) {
  const scale = 1920 / width;
  const context = await browser.newContext({
    viewport: { width, height: height ?? Math.round(804 / scale) },
    deviceScaleFactor: scale,
    reducedMotion: 'no-preference',
  });
  await context.addInitScript(() => localStorage.setItem('avyakt-sound', 'off'));
  const page = await context.newPage();
  await page.clock.install();
  return page;
}

async function record(page, name, frames, step = async () => {}, clip) {
  const dir = join(OUT, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
  for (let f = 0; f < frames; f++) {
    await step(f);
    await page.clock.runFor(f % 3 === 2 ? 41 : 42);
    await page.screenshot({ path: join(dir, `f${String(f + 1).padStart(4, '0')}.png`), clip });
  }
  console.log(`${name}: ${frames} frames, ${(frames / FPS).toFixed(2)} s`);
}

const ease = (t) => t * t * (3 - 2 * t);

const SHOTS = {
  // Free flight in Act I's live world: forward with W, looking round by dragging.
  async fly(browser) {
    const page = await open(browser, 1280, 692);
    await page.goto(`${BASE}/fly`);
    await page.locator('[data-world="1"]').click();
    await page.waitForFunction(() => document.documentElement.dataset.fly === 'on', null, {
      timeout: 120_000,
    });
    console.log(
      'renderer:',
      await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        const info = gl?.getExtension('WEBGL_debug_renderer_info');
        return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
      }),
    );
    await page.locator('[data-fly-canvas]').focus();
    await page
      .locator('[data-fly-stage]')
      .evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY + 1));
    await page.mouse.move(640, 260);
    await page.mouse.down();
    await page.keyboard.down('w');
    await record(page, 'fly', 96, (f) => page.mouse.move(640 + 150 * ease(Math.min(1, f / 90)), 260), {
      x: 0,
      y: 0,
      width: 1280,
      height: 536,
    });
    await page.context().close();
  },
  // The terminal under the credits: the answer to `help` is up, then `open anchor` is typed.
  async terminal(browser) {
    const page = await open(browser, 720);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(BASE);
    const box = page.getByRole('textbox', { name: /command/i });
    await box.fill('help');
    await box.press('Enter');
    await box.fill('');
    await box.evaluate((e) => scrollBy(0, e.getBoundingClientRect().top - 70));
    const text = 'open anchor';
    await record(page, 'terminal', 60, async (f) => {
      const i = (f - 5) / 3;
      if (Number.isInteger(i) && text[i]) await page.keyboard.type(text[i]);
    });
    await page.context().close();
  },
  // Anchor's case study, where that command leads.
  async case(browser) {
    const page = await open(browser, 1000);
    await page.goto(`${BASE}/work/anchor`);
    await page.waitForLoadState('networkidle');
    await record(page, 'case', 48, (f) =>
      page.evaluate((y) => scrollTo(0, y), 110 + 230 * ease(Math.min(1, f / 32))),
    );
    await page.context().close();
  },
  // The Work directory, scrolling through the flagships.
  async work(browser) {
    const page = await open(browser, 1000);
    await page.goto(`${BASE}/work`);
    await page.waitForLoadState('networkidle');
    await page.locator('[data-evidence="karigar"] img').scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelector('[data-evidence="karigar"] img')?.naturalWidth > 0,
    );
    const top = await page
      .locator('#tier-flagship')
      .evaluate((e) => e.getBoundingClientRect().top + scrollY - 90);
    const end = await page
      .locator('[data-id="karigar"]')
      .evaluate((e) => e.getBoundingClientRect().top + scrollY - 60);
    await record(page, 'work', 60, (f) =>
      page.evaluate((y) => scrollTo(0, y), top + (end - top) * ease(Math.min(1, f / 42))),
    );
    await page.context().close();
  },
};

const server = spawn(process.execPath, ['scripts/serve-dist.mjs', String(PORT)], { stdio: 'ignore' });
// The full browser with the graphics card; the headless shell would draw Fly in software.
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
try {
  await new Promise((r) => setTimeout(r, 800));
  for (const [name, shot] of Object.entries(SHOTS))
    if (!wanted.length || wanted.includes(name)) await shot(browser);
} finally {
  await browser.close();
  server.kill();
}
