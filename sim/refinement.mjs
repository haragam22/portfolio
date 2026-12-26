import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

// Start scripts/serve-dist.mjs on port 4349. Every visitor gets fresh storage.
const base = 'http://localhost:4349';
const browser = await chromium.launch();
const durations = [];
const failures = [];
let visitor = 0;
async function run() {
  while (visitor < 1000) {
    const id = visitor++;
    const mobile = id % 2 === 0;
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      reducedMotion: id % 5 === 0 && !mobile ? 'no-preference' : 'reduce',
    });
    const start = performance.now();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) errors.push('unexpected score request');
    });
    try {
      await page.goto(base);
      if (id % 5 === 0 && !mobile) {
        await page.locator('[data-sound-gate] a').click();
      } else if (id % 5 === 1) {
        await page.locator('summary').first().click();
        const pdf = page.locator('header details a').nth(id % 2);
        const response = await context.request.get(base + (await pdf.getAttribute('href')));
        assert.equal((await response.body()).subarray(0, 5).toString(), '%PDF-');
      } else {
        await page.locator('.title a', { hasText: 'Selected work' }).click();
      }
      if (page.url().includes('/work#')) {
        const tier = page.locator('[data-tier="flagship"]');
        await tier
          .locator('a[href^="/work/"]')
          .nth(id % 3)
          .click();
        assert.ok((await page.locator('main h1').innerText()).trim());
      }
      if (id % 5 === 2) {
        await page.goto(base + '/work-with-me');
        assert.match(
          await page.getByRole('link', { name: 'Email about a role' }).getAttribute('href'),
          /^mailto:/,
        );
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.deepEqual(errors, []);
    } catch (e) {
      failures.push({ id, error: String(e).slice(0, 240) });
    } finally {
      durations.push(performance.now() - start);
      await context.close();
    }
  }
}
try {
  await Promise.all(Array.from({ length: 6 }, run));
} finally {
  await browser.close();
}
console.log(
  JSON.stringify(
    { sessions: durations.length, p95ms: Math.round(durations.sort((a, b) => a - b)[949]), failures },
    null,
    2,
  ),
);
if (failures.length) process.exitCode = 1;
