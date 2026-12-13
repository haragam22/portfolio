// Frame-time probe for the Space scene (archive/technical-dots.md §10: 60 FPS on the reference laptop).
// Serves dist/ with the real headers, opens /space in Chrome with the GPU, flies the camera to
// every project and orbits, and records requestAnimationFrame intervals. Prints a JSON summary.
//
//   npm run build && node scripts/fps.mjs [--headed]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const PORT = 20000 + (process.pid % 20000);
const headed = process.argv.includes('--headed');
// --story: let the home page autopilot run its whole 92 s story and record every frame.
const storyMode = process.argv.includes('--story');
const server = spawn(process.execPath, ['scripts/serve-dist.mjs', String(PORT)], { stdio: 'ignore' });

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://localhost:${PORT}/space`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

try {
  await waitForServer();
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: !headed,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  });
  if (storyMode) {
    await page.goto(`http://localhost:${PORT}/`);
    await page.locator('[data-story][data-scene="3d"] canvas').waitFor({ timeout: 15000 });
    await page.evaluate(() => {
      const w = /** @type {any} */ (window);
      w.__frames = [];
      let last = performance.now();
      const tick = (t) => {
        w.__frames.push(t - last);
        last = t;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.locator('[data-story][data-autopilot="off"]').waitFor({ timeout: 120000 });
    const frames = (await page.evaluate(() => /** @type {any} */ (window).__frames)).slice(5);
    const sorted = [...frames].sort((a, b) => a - b);
    const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
    console.log(
      JSON.stringify(
        {
          mode: 'story',
          frames: frames.length,
          p50_ms: +pct(50).toFixed(2),
          p99_ms: +pct(99).toFixed(2),
          max_ms: +sorted[sorted.length - 1].toFixed(2),
          over_20ms: frames.filter((f) => f > 20).length,
          over_50ms: frames.filter((f) => f > 50).length,
        },
        null,
        2,
      ),
    );
    await browser.close();
    server.kill();
    process.exit(0);
  }
  await page.goto(`http://localhost:${PORT}/space`);
  await page.locator('[data-space][data-mode="3d"]').waitFor();
  await page.locator('[data-scene] canvas').waitFor();
  await page.waitForTimeout(1000);
  const renderer = await page.evaluate(() => {
    const gl = document.querySelector('[data-scene] canvas')?.getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
  });

  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__frames = [];
    let last = performance.now();
    const tick = (t) => {
      w.__frames.push(t - last);
      last = t;
      if (w.__frames.length < 100000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Fly to every project (camera eases ~1 s each), then orbit by dragging.
  const rows = page.locator('[data-ranking] li button');
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    await rows.nth(i).click();
    await page.waitForTimeout(900);
  }
  await page.keyboard.press('Escape');
  const box = await page.locator('[data-scene] canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
    await page.mouse.down();
    for (let i = 0; i < 60; i++) {
      await page.mouse.move(box.x + box.width * (0.3 + i * 0.006), box.y + box.height * 0.5);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
  }
  // Steer the pad: every step re-ranks and redraws.
  const x = page.getByRole('slider').first();
  await x.focus();
  for (let i = 0; i < 40; i++) await x.press(i < 20 ? 'ArrowRight' : 'ArrowLeft');

  const frames = (await page.evaluate(() => /** @type {any} */ (window).__frames)).slice(5);
  const sorted = [...frames].sort((a, b) => a - b);
  const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
  console.log(
    JSON.stringify(
      {
        renderer,
        headless: !headed,
        frames: frames.length,
        p50_ms: +pct(50).toFixed(2),
        p95_ms: +pct(95).toFixed(2),
        p99_ms: +pct(99).toFixed(2),
        max_ms: +sorted[sorted.length - 1].toFixed(2),
        over_20ms: frames.filter((f) => f > 20).length,
        over_50ms: frames.filter((f) => f > 50).length,
        fps_mean: +(1000 / (frames.reduce((a, b) => a + b, 0) / frames.length)).toFixed(1),
      },
      null,
      2,
    ),
  );
  await browser.close();
} finally {
  server.kill();
}
