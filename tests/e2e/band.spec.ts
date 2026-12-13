// The inner-page head band (global.css .band) must be one even panel edge to edge: the outer
// box-shadow that makes it full-bleed does not paint under the element itself, which left a
// darker box inside a lighter strip on wide screens (owner report 2026-12-13).
import { expect, test, type Page } from '@playwright/test';

const PAGES = ['/work', '/work/anchor', '/work/gallasaathi', '/about', '/fly', '/no-such-page'];

async function pixel(page: Page, x: number, y: number) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return png.toString('base64');
}

for (const [w, h] of [
  [1920, 1080],
  [1280, 800],
  [390, 844],
] as const) {
  for (const path of PAGES) {
    test(`${path} at ${w}: the head band is one colour from edge to edge`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(path);
      const band = page.locator('.band').first();
      const box = await band.boundingBox();
      expect(box).not.toBeNull();
      if (!box) return;
      const y = Math.round(box.y + box.height / 2);
      // Sample just outside the left edge, inside the band, and just outside the right edge.
      const xs = [
        Math.max(1, Math.round(box.x) - 4),
        Math.round(box.x + 8),
        Math.min(w - 2, Math.round(box.x + box.width) + 4),
      ];
      // Text could sit at the inner sample: pick the band's own padding row instead.
      const yPad = Math.round(box.y + 20);
      const shots = await Promise.all(xs.map((x) => pixel(page, x, yPad)));
      expect(new Set(shots).size, `${path} ${w}: ${xs.join(',')} @ ${yPad} (mid ${y})`).toBe(1);
    });
  }
}
