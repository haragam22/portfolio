import { expect, test } from '@playwright/test';

// Phones are a first-class audience (spec §5.7): at every listed width, portrait and landscape,
// no page scrolls sideways, every tap target is at least 44 px, and body text is at least 16 px.

const PATHS = ['/', '/work', '/work/anchor', '/about', '/resume', '/work-with-me', '/fly', '/no-such-page'];
const VIEWPORTS: [number, number][] = [
  [360, 740],
  [390, 844],
  [414, 896],
  [430, 932],
  [768, 1024],
  [740, 360],
  [844, 390],
  [896, 414],
  [1024, 768],
];

for (const [width, height] of VIEWPORTS) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } });
    for (const path of PATHS) {
      test(`${path} fits, taps and reads`, async ({ page }) => {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const r = await page.evaluate(() => {
          const visible = (el: Element) => {
            const b = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            return (
              b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && !el.closest('.visually-hidden')
            );
          };
          // Inline links inside running text are exempt (WCAG 2.5.8 inline exception).
          const inline = (el: Element) => {
            if (el.tagName !== 'A') return false;
            const p = el.parentElement;
            if (!p || !['P', 'LI', 'DD', 'TD'].includes(p.tagName)) return false;
            return (p.textContent ?? '').trim().length > (el.textContent ?? '').trim().length;
          };
          const small = [...document.querySelectorAll('a, button, input, select, textarea, summary')]
            .filter((el) => visible(el) && !inline(el))
            .filter((el) => {
              const b = el.getBoundingClientRect();
              const isField = ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
              const box =
                el.tagName === 'INPUT' && ['checkbox', 'radio'].includes((el as HTMLInputElement).type);
              const target = box ? (el.closest('label') ?? el).getBoundingClientRect() : b;
              return isField ? target.height < 44 : target.height < 44 || target.width < 44;
            })
            .map(
              (el) =>
                `${el.outerHTML.slice(0, 120)} (${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)})`,
            );
          const tinyText = [...document.querySelectorAll('main p')]
            .filter((el) => visible(el) && !el.closest('.label, .mono, .num, .note, small, figcaption'))
            .filter(
              (el) =>
                !el.classList.contains('label') &&
                !el.classList.contains('mono') &&
                !el.classList.contains('note'),
            )
            .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
            .map((el) => `${el.outerHTML.slice(0, 120)} (${getComputedStyle(el).fontSize})`);
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            small,
            tinyText,
          };
        });
        expect(r.overflow, 'horizontal scroll (px)').toBeLessThanOrEqual(0);
        expect(r.small, 'tap targets under 44 px').toEqual([]);
        expect(r.tinyText, 'body text under 16 px').toEqual([]);
      });
    }
  });
}
