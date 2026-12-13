// No serious or critical axe violations on any page (film site, F1), on desktop and at phone width.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PROJECTS = [
  'karigar',
  'gallasaathi',
  'sonicscript',
  'deepsight',
  'jal-drishti',
  'markettrace',
  'crescendo-defence',
  'horizon',
  'anchor',
];

async function serious(page: Page) {
  const r = await new AxeBuilder({ page }).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

for (const path of [
  '/',
  '/work',
  '/fly',
  '/about',
  '/work-with-me',
  '/404',
  ...PROJECTS.map((p) => `/work/${p}`),
]) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('load');
    expect(await serious(page)).toEqual([]);
  });
}

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const path of ['/', '/work', '/work/anchor', '/about', '/work-with-me', '/fly']) {
    test(`axe at 390px: ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('load');
      expect(await serious(page)).toEqual([]);
    });
  }
});
