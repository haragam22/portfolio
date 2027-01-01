// Run against scripts/serve-dist.mjs 4349. Count actual GPU submissions without reading pixels.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 }, reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    let count = 0;
    for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const original = WebGL2RenderingContext.prototype[method];
      WebGL2RenderingContext.prototype[method] = function (...args) {
        if (this.canvas.matches?.('[data-fly-canvas]')) count++;
        return original.apply(this, args);
      };
    }
    window.drawCount = () => count;
  });
  await page.goto('http://localhost:4349/fly');
  await page.locator('[data-world="2"]').click();
  await page.waitForSelector('html[data-fly="on"]', { timeout: 90000 });
  const sample = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      return window.drawCount();
    });
  const first = await sample();
  const idle = await sample();
  console.log({
    first,
    idle,
    renderer: await page.evaluate(() => {
      const gl = document.querySelector('[data-fly-canvas]').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    }),
  });
  assert.ok(first > 0);
  assert.equal(idle, first, 'stationary scene was redrawn');
  await page.locator('[data-fly-next]').click();
  const moved = await sample();
  assert.ok(moved > idle);
  await page.locator('[data-fly-open]').click();
  await page.waitForSelector('dialog[data-drawer][open]');
  const covered = await sample();
  assert.equal(await sample(), covered, 'drawer still renders the world');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 820, height: 520 });
  const resized = await sample();
  assert.ok(resized > covered);
  assert.equal(await sample(), resized);
  console.log({ moved, covered, resized });
} finally {
  await browser.close();
}
