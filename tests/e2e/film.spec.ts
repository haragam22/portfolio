import { expect, test, type Page } from '@playwright/test';

// F3: the film on the home (spec §5.2). Desktop, motion on; everything else gets the stills version.

test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 810 } });
// Each test loads whole acts into memory (6–9 MB each); under a full parallel run that needs more than 30 s.
test.describe.configure({ timeout: 90_000 });

/** Index into an array, failing the test when the item is missing. */
function at<T>(a: readonly T[] | null | undefined, i: number): T {
  const v = a?.[i];
  if (v === undefined) throw new Error(`missing item ${i}`);
  return v;
}

const CHAPTERS: [string, string][] = [
  ['deepsight', 'DEEPSIGHT'],
  ['jal-drishti', 'Jal Drishti'],
  ['markettrace', 'MarketTrace'],
  ['karigar', 'Karigar'],
  ['sonicscript', 'SonicScript'],
  ['gallasaathi', 'GallaSaathi'],
  ['anchor', 'Anchor'],
  ['crescendo-defence', 'Crescendo Defence'],
  ['horizon', 'HORIZON'],
];

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

async function filmOn(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-film', 'on');
  return errors;
}

/** Jump to a chapter and wait until its hold is on screen and the picture has settled. */
async function chapter(page: Page, id: string, title: string) {
  await page.locator(`[data-chapter="${id}"]`).click();
  await expect(page.locator('[data-brief] h2')).toHaveText(new RegExp(title, 'i'), { timeout: 15_000 });
  await expect(page.locator(`polygon[data-key="${id}:screen"]`)).toHaveClass(/on/, { timeout: 15_000 });
  await expect(page.locator('[data-brief]')).toHaveClass(/on/);
  await expect
    .poll(() => page.locator('[data-stage]').getAttribute('data-settled'), { timeout: 15_000 })
    .toBe('1');
}

const outlineBox = (page: Page, key: string) =>
  page.locator(`polygon[data-key="${key}"]`).evaluate((p): Box => {
    const pts = (p.getAttribute('points') ?? '')
      .trim()
      .split(/\s+/)
      .map((s) => s.split(',').map(Number));
    const xs = pts.map((q) => q[0] ?? NaN);
    const ys = pts.map((q) => q[1] ?? NaN);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  });

const briefBox = (page: Page) =>
  page.locator('[data-brief]').evaluate((e): Box => {
    const r = e.getBoundingClientRect();
    return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
  });

const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test('the poster paints first, then Act I can play', async ({ page }) => {
  await filmOn(page);
  await expect(page.locator('.title img[fetchpriority="high"]')).toHaveCount(1);
  await expect
    .poll(() => page.locator('video[data-act-video="1"]').evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThanOrEqual(2);
});

test('turning the film on moves nothing on screen (CLS under 0.1)', async ({ page }) => {
  await page.setViewportSize({ width: 1350, height: 940 });
  await page.addInitScript(() => {
    (window as unknown as { cls: number }).cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
        if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await filmOn(page);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.02);
});

test("each act's heading stays up from the act's start to its end", async ({ page }) => {
  await filmOn(page);
  const cap = (n: number) => page.locator(`[data-cap-act="${n}"]`);
  for (const [id, n] of [
    ['markettrace', 1],
    ['gallasaathi', 2],
    ['horizon', 3],
  ] as const) {
    await page.locator(`[data-chapter="${id}"]`).click();
    await expect(page.locator('[data-brief]')).toHaveClass(/on/, { timeout: 20_000 });
    await expect(cap(n)).toHaveClass(/on/);
    for (const m of [1, 2, 3]) if (m !== n) await expect(cap(m)).not.toHaveClass(/on/);
  }
});

test('every chapter lands on its hold: card shows the project, outline on its screen, card clear of it', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors = await filmOn(page);
  for (const [id, title] of CHAPTERS) {
    await chapter(page, id, title);
    const on = await page
      .locator('polygon.on')
      .evaluateAll((ps) => ps.map((p) => p.getAttribute('data-key')));
    expect(
      on.every((k) => k?.startsWith(`${id}:`)),
      `${id}: ${on.join(', ')}`,
    ).toBe(true);
    expect(overlap(await briefBox(page), await outlineBox(page, `${id}:screen`)), id).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('around a pushed-in screen the band shows the scene, blurred, not black', async ({ page }) => {
  await filmOn(page);
  await chapter(page, 'jal-drishti', 'Jal Drishti');
  const amb = page.locator('[data-ambient]');
  await expect.poll(() => amb.evaluate((c) => Number(getComputedStyle(c).opacity))).toBeGreaterThan(0.95);
  const mean = await amb.evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data ?? new Uint8ClampedArray();
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += (d[i] ?? 0) + (d[i + 1] ?? 0) + (d[i + 2] ?? 0);
    return s / (d.length / 4) / 3;
  });
  expect(mean).toBeGreaterThan(20);
});

test('the ambient glow is cheap: a tiny canvas scaled up, no CSS blur filter (laptop jitter, 2026-12-13)', async ({
  page,
}) => {
  await filmOn(page);
  const amb = page.locator('[data-ambient]');
  expect(await amb.evaluate((c) => getComputedStyle(c).filter)).toBe('none');
  expect(await amb.evaluate((c: HTMLCanvasElement) => c.width)).toBeLessThanOrEqual(48);
});

test('acts II and III load into memory right after Act I, without waiting for a scroll', async ({ page }) => {
  await filmOn(page);
  for (const n of [2, 3])
    await expect
      .poll(
        () => page.locator(`video[data-act-video="${n}"]`).evaluate((v: HTMLVideoElement) => v.currentSrc),
        {
          timeout: 30_000,
        },
      )
      .toMatch(/^blob:/);
});

test('the ambient glow costs no smoothness while scrolling (laptop jitter, 2026-12-13)', async ({ page }) => {
  // Same scroll twice, glow shown then hidden: machine load hits both runs alike, the glow's own cost
  // is the difference. Before the fix: 23.7% of frames over 25 ms with it, 0.3% without.
  test.setTimeout(180_000);
  await filmOn(page);
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll<HTMLVideoElement>('video[data-act-video]')].every(
        (v) => v.currentSrc.startsWith('blob:') && v.readyState >= 2,
      ),
    null,
    { timeout: 60_000 },
  );
  await page.mouse.move(700, 450);
  const slowWhileScrolling = async (dy: number) => {
    await page.evaluate(() => {
      const w = window as unknown as { __t: number[]; __on: boolean };
      w.__t = [];
      w.__on = true;
      let last = performance.now();
      const f = (t: number) => {
        w.__t.push(t - last);
        last = t;
        if (w.__on) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    for (let i = 0; i < 200; i++) {
      await page.mouse.wheel(0, dy);
      await page.waitForTimeout(16);
    }
    const t = await page.evaluate(() => {
      const w = window as unknown as { __t: number[]; __on: boolean };
      w.__on = false;
      return w.__t.slice(5);
    });
    return t.filter((x) => x > 25).length / t.length;
  };
  const shown = await slowWhileScrolling(40);
  await page.locator('[data-ambient]').evaluate((c: HTMLElement) => (c.style.display = 'none'));
  const hidden = await slowWhileScrolling(-40);
  expect(shown - hidden).toBeLessThan(0.05);
});

test('acts play from memory, so scroll seeks never wait on the network', async ({ page }) => {
  await filmOn(page);
  await expect
    .poll(() => page.locator('video[data-act-video="1"]').evaluate((v: HTMLVideoElement) => v.currentSrc))
    .toMatch(/^blob:/);
});

test('the outline holds still and never blinks during a hold', async ({ page }) => {
  test.setTimeout(120_000);
  await filmOn(page);
  for (const [id, title] of [at(CHAPTERS, 0), at(CHAPTERS, 4), at(CHAPTERS, 8)]) {
    await chapter(page, id, title);
    const rec = await page.locator(`polygon[data-key="${id}:screen"]`).evaluate(
      (p) =>
        new Promise<{ on: boolean; pts: string }[]>((done) => {
          const out: { on: boolean; pts: string }[] = [];
          const tick = () => {
            out.push({ on: p.classList.contains('on'), pts: p.getAttribute('points') ?? '' });
            if (out.length < 60) requestAnimationFrame(tick);
            else done(out);
          };
          requestAnimationFrame(tick);
        }),
    );
    expect(rec.filter((r) => !r.on).length, `${id} blinks`).toBe(0);
    const nums = rec.map((r) => r.pts.split(/[\s,]+/).map(Number));
    const jump = Math.max(
      ...nums.slice(1).map((n, i) => Math.max(...n.map((v, j) => Math.abs(v - at(at(nums, i), j))))),
    );
    expect(jump, `${id} corner movement`).toBeLessThanOrEqual(1);
  }
});

test('the card stays clear of the screen when the window goes ultrawide mid-hold', async ({ page }) => {
  await filmOn(page);
  await chapter(page, 'anchor', 'Anchor');
  await page.setViewportSize({ width: 2560, height: 1080 });
  await expect
    .poll(async () => overlap(await briefBox(page), await outlineBox(page, 'anchor:screen')))
    .toBe(false);
  const b = await briefBox(page);
  expect(b.x1).toBeLessThanOrEqual(2560);
});

test('DEEPSIGHT opens its write-up; Esc returns focus and keeps the place', async ({ page }) => {
  await filmOn(page);
  await chapter(page, 'deepsight', 'DEEPSIGHT');
  const read = page.locator('[data-brief] [data-read]');
  await read.focus();
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  const dialog = page.locator('dialog[data-drawer]');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Problem' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(read).toBeFocused();
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThanOrEqual(2);
});

test('a written project opens its case study in the drawer, built into the page', async ({ page }) => {
  const fetched: string[] = [];
  page.on('request', (r) => fetched.push(r.url()));
  await filmOn(page);
  await chapter(page, 'anchor', 'Anchor');
  await page.locator('[data-brief] [data-read]').click();
  const dialog = page.locator('dialog[data-drawer]');
  await expect(dialog.getByRole('heading', { name: 'Problem' })).toBeVisible();
  await expect(dialog).toContainText('127/132');
  expect(fetched.some((u) => u.includes('/work/anchor'))).toBe(false);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('the screen itself is a link to the write-up', async ({ page }) => {
  await filmOn(page);
  await chapter(page, 'anchor', 'Anchor');
  const hot = page.locator('[data-hot="anchor:screen"]');
  await expect(hot).toHaveAttribute('href', '/work/anchor');
  await hot.click();
  await expect(page.locator('dialog[data-drawer]')).toContainText('127/132');
});

test('Skip the film is the first stop in the page and lands on the credits', async ({ page }) => {
  await filmOn(page);
  const skip = page.getByRole('link', { name: 'Skip the film' });
  await skip.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#credits-h')).toBeFocused();
  await expect(page.locator('[data-credits]')).toBeInViewport();
});

test('after the film, the credits and actions scroll over the last frame', async ({ page }) => {
  await filmOn(page);
  await page.keyboard.press('End');
  await page.locator('[data-actions]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-actions]')).toBeInViewport();
  // Credits on black: the picture fades out once the film is over.
  await expect(page.locator('[data-stage]')).toHaveClass(/past/);
  await expect
    .poll(() => page.locator('[data-stage]').evaluate((e) => getComputedStyle(e).opacity))
    .toBe('0');
});

test('a missing film falls back to the stills, without errors', async ({ page }) => {
  await page.route('**/film/act1.mp4', (r) => r.fulfill({ status: 404, body: '' }));
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-film', 'off');
  await expect(page.locator('[data-project] img').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('no outline is drawn for an act whose tracks have not arrived', async ({ page }) => {
  await page.route('**/film/tracks-act2.json', () => {
    /* never answer */
  });
  await filmOn(page);
  await page.locator('[data-chapter="karigar"]').click();
  await expect(page.locator('[data-brief] h2')).toHaveText(/Karigar/, { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(page.locator('polygon.on')).toHaveCount(0);
});

test('reduced motion gets the stills; phones never get the scrubbed film (they get the chapter player)', async ({
  browser,
}) => {
  for (const [opts, film] of [
    [{ reducedMotion: 'reduce' as const }, 'off'],
    [{ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 'phone'],
  ] as const) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-film', film);
    await expect(page.locator('video[data-act-video]')).toHaveCount(0);
    await expect(page.locator('[data-project] img')).toHaveCount(9);
    await ctx.close();
  }
});

test('while an act is still downloading, a chapter jump shows its still and card at once, then the film', async ({
  page,
}) => {
  // Hold Act III's download (a slow connection: 7 MB at a few Mbit/s is tens of seconds).
  let release: () => void = () => undefined;
  const gate = new Promise<void>((res) => (release = res));
  await page.route('**/film/act3.mp4', async (r) => {
    await gate;
    await r.continue();
  });
  await filmOn(page);
  await page.locator('[data-chapter="horizon"]').click();
  await expect(page.locator('[data-brief] h2')).toHaveText(/HORIZON/, { timeout: 8_000 });
  const wait = page.locator('[data-film-wait]');
  await expect(wait).toBeVisible();
  await expect(wait).toHaveAttribute('src', /stills\/horizon-1280\.webp$/);
  await expect(page.locator('[data-film-loading]')).toContainText('Act III');
  release();
  await expect(wait).toBeHidden({ timeout: 30_000 });
  await expect(page.locator('[data-film-loading]')).toBeHidden();
  await expect(page.locator(`polygon[data-key="horizon:screen"]`)).toHaveClass(/on/, { timeout: 15_000 });
});

test('chapter jumps stay coherent: forwards, back, across acts and changed mid-flight', async ({ page }) => {
  await filmOn(page);
  // Every painted frame: a card that is showing names the chapter the rail marks.
  await page.evaluate(() => {
    const w = window as unknown as { bad: string[]; seen: number };
    w.bad = [];
    w.seen = 0;
    const tick = () => {
      const card = document.querySelector('[data-brief].on h2')?.textContent.trim().toLowerCase();
      const mark = document.querySelector('[data-chapter][aria-current]')?.textContent.trim().toLowerCase();
      if (card) {
        w.seen++;
        if (card !== mark) w.bad.push(`${card} / ${mark ?? 'none'}`);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await chapter(page, 'deepsight', 'DEEPSIGHT');
  await chapter(page, 'sonicscript', 'SonicScript'); // Act I to II, past five projects
  await chapter(page, 'karigar', 'Karigar'); // backwards
  await chapter(page, 'anchor', 'Anchor'); // Act II to III
  // Four choices faster than any of them can arrive: the last one wins.
  for (const id of ['deepsight', 'horizon', 'markettrace']) {
    await page.locator(`[data-chapter="${id}"]`).click();
    await page.waitForTimeout(120);
  }
  await chapter(page, 'gallasaathi', 'GallaSaathi');
  await expect(page.locator('[data-chapter][aria-current]')).toHaveAttribute('data-chapter', 'gallasaathi');
  const r = await page.evaluate(() => {
    const w = window as unknown as { bad: string[]; seen: number };
    return { bad: [...new Set(w.bad)], seen: w.seen };
  });
  expect(r.seen).toBeGreaterThan(20);
  expect(r.bad).toEqual([]);
});

test.describe('sound', () => {
  test('off by default: no audio requested until the visitor presses Sound', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await filmOn(page);
    const btn = page.locator('[data-sound-switch]').first();
    await expect(btn).toHaveText('Music: off');
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(800);
    expect(audio).toEqual([]);
    await btn.click();
    await expect(btn).toHaveText('Music: on');
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'on');
    await expect.poll(() => audio).toContain('/audio/opening.flac');
  });

  test('the score follows the act, hushes while a write-up is open, and turns off again', async ({
    page,
  }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await filmOn(page);
    await page.locator('[data-sound-switch]').first().click();
    await page.locator('[data-chapter="horizon"]').click();
    await expect.poll(() => audio, { timeout: 20_000 }).toContain('/audio/act3.flac');
    await expect(page.locator('[data-brief] [data-read]')).toBeVisible({ timeout: 20_000 });
    await page.locator('[data-brief] [data-read]').click();
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'hushed');
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'on');
    await page.locator('[data-sound-switch]').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'off');
  });

  test('the credits play the closing cue', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await filmOn(page);
    await page.locator('[data-sound-switch]').first().click();
    await expect.poll(() => audio).toContain('/audio/opening.flac');
    await page.locator('[data-chapter-credits]').click();
    await expect.poll(() => audio, { timeout: 30_000 }).toContain('/audio/closing.flac');
  });

  test('a visitor who turned it on finds it on next time, starting at their first touch', async ({
    page,
  }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await page.addInitScript(() => localStorage.setItem('avyakt-sound', 'on'));
    await filmOn(page);
    await expect(page.locator('[data-sound-switch]').first()).toHaveText('Music: on');
    await page.waitForTimeout(500);
    expect(audio).toEqual([]); // browsers forbid sound before a gesture; nothing is fetched early
    await page.mouse.click(700, 400);
    await expect.poll(() => audio).toContain('/audio/opening.flac');
  });

  test('a remembered "on" that has not started turns off when its switch is pressed', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await page.addInitScript(() => localStorage.setItem('avyakt-sound', 'on'));
    await filmOn(page);
    const btn = page.locator('[data-sound-switch]').first();
    await btn.click();
    await expect(btn).toHaveText('Music: off');
    await page.waitForTimeout(500);
    expect(audio).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('avyakt-sound'))).toBe('off');
  });

  test('a radio card names the track and its composer when sound starts and when the act changes', async ({
    page,
  }) => {
    await filmOn(page);
    const card = page.locator('[data-now-playing]');
    await expect(card).toBeHidden();
    await page.locator('[data-sound-switch]').first().click();
    await expect(card).toBeVisible();
    await expect(card).toContainText('The Unmanifest');
    await expect(card).toContainText('Original adaptive score');
    await expect(card.locator('.np-credit')).toHaveCSS('font-size', '24px');
    await expect(card).toBeHidden({ timeout: 10_000 });
    await page.locator('[data-chapter="horizon"]').click();
    await expect(card).toContainText('Act III', { timeout: 20_000 });
    await expect(card).toBeVisible();
  });
});

test('deep in the film, the write-up drawer is on screen and scrolls to its end', async ({ page }) => {
  await filmOn(page);
  await page.locator('[data-chapter="anchor"]').click();
  await expect(page.locator('[data-brief] [data-read]')).toBeVisible({ timeout: 20_000 });
  await page.locator('[data-brief] [data-read]').click();
  const d = page.locator('dialog[data-drawer]');
  await expect(d).toBeInViewport({ ratio: 0.9 });
  await page.mouse.move(1200, 400);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 600);
  await expect
    .poll(() => d.evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 2))
    .toBe(true);
  await expect(d).toBeInViewport({ ratio: 0.9 });
});

test('the drawer reads like the write-up page: Close never covers text, headings spaced, table heads left', async ({
  page,
}) => {
  await filmOn(page);
  await page.locator('[data-chapter="anchor"]').click();
  await expect(page.locator('[data-brief] [data-read]')).toBeVisible({ timeout: 20_000 });
  await page.locator('[data-brief] [data-read]').click();
  const d = page.locator('dialog[data-drawer]');
  await expect(d).toBeInViewport({ ratio: 0.9 });
  for (const f of [0, 0.3, 0.6, 1]) {
    const overlaps = await d.evaluate((el, f) => {
      el.scrollTop = (el.scrollHeight - el.clientHeight) * f;
      // What is painted along Close's row, across the drawer: only the bar (text scrolls under it, unseen).
      const close = el.querySelector('[data-drawer-close]');
      if (!close) return -1;
      const c = close.getBoundingClientRect();
      const d = el.getBoundingClientRect();
      const y = c.top + c.height / 2;
      return [0.05, 0.3, 0.6, 0.9]
        .map((t) => document.elementFromPoint(d.left + d.width * t, y))
        .filter((n) => !n?.closest('[data-drawer-bar]')).length;
    }, f);
    expect(overlaps, `scroll ${f}`).toBe(0);
  }
  const style = await d.evaluate((el) => {
    const h2 = el.querySelector('[data-drawer-body] h2:not(:first-child)');
    if (!h2) return { mt: 0, th: 'missing h2' };
    const th = el.querySelector('[data-drawer-body] th');
    return {
      mt: parseFloat(getComputedStyle(h2).marginTop),
      th: th ? getComputedStyle(th).textAlign : 'left',
    };
  });
  expect(style.mt).toBeGreaterThan(20);
  expect(['left', 'start']).toContain(style.th);
});

test('a project without a write-up yet links to its GitHub in the drawer', async ({ page }) => {
  await filmOn(page);
  await page.locator('[data-chapter="deepsight"]').click();
  await expect(page.locator('[data-brief] [data-read]')).toBeVisible({ timeout: 20_000 });
  await page.locator('[data-brief] [data-read]').click();
  const d = page.locator('dialog[data-drawer]');
  await expect(d.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/haragam22/DEEPSIGHT',
  );
});

test.describe('the sound question (owner 2026-12-14)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('a first visit asks about sound while the whole film downloads behind the card', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => asked.push(new URL(r.url()).pathname));
    await page.goto('/');
    const gate = page.locator('dialog[data-sound-gate]');
    await expect(gate).toBeVisible();
    await expect(gate.getByRole('heading')).toHaveText('This film has a score.');
    await expect(gate.getByRole('button', { name: 'Enter with sound' })).toBeFocused();
    await expect(gate.getByRole('button', { name: 'Enter without sound' })).toBeVisible();
    await expect(gate.locator('[data-gate-progress]')).toHaveText(/Loading the film… \d+%|The film is ready/);
    // All three acts start downloading while the visitor decides.
    for (const n of [1, 2, 3]) await expect.poll(() => asked).toContain(`/film/act${n}.mp4`);
    expect(asked.filter((u) => u.startsWith('/audio/'))).toEqual([]);
    await expect(gate.locator('[data-gate-progress]')).toHaveText('The film is ready', { timeout: 60_000 });
  });

  test('Enter with sound starts the score at once and is remembered', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Enter with sound' }).click();
    await expect(page.locator('dialog[data-sound-gate]')).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'on');
    await expect.poll(() => audio).toContain('/audio/opening.flac');
    await expect(page.locator('[data-sound-switch]').first()).toHaveText('Music: on');
    expect(await page.evaluate(() => localStorage.getItem('avyakt-sound'))).toBe('on');
  });

  test('Enter without sound stays silent and is not asked again', async ({ page }) => {
    const audio: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/audio/')) audio.push(new URL(r.url()).pathname);
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Enter without sound' }).click();
    await expect(page.locator('dialog[data-sound-gate]')).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-sound', 'off');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-film', 'on');
    await page.waitForTimeout(500);
    await expect(page.locator('dialog[data-sound-gate]')).toBeHidden();
    expect(audio).toEqual([]);
  });

  test('Esc answers "without sound"', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('dialog[data-sound-gate]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[data-sound-gate]')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('avyakt-sound'))).toBe('off');
  });

  test('reduced motion (the stills page) is never asked', async ({ browser }) => {
    const ctx = await browser.newContext({
      reducedMotion: 'reduce',
      storageState: { cookies: [], origins: [] },
    });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForTimeout(800);
    await expect(page.locator('dialog[data-sound-gate]')).toBeHidden();
    await ctx.close();
  });
});

test('the Music switch is a clear, big control that says whether music is on', async ({ page }) => {
  await filmOn(page);
  const btn = page.locator('[data-sound-switch]').first();
  await expect(btn).toHaveText('Music: off');
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  const r = await btn.evaluate((b) => {
    const s = getComputedStyle(b);
    const box = b.getBoundingClientRect();
    return { h: box.height, w: box.width, font: parseFloat(s.fontSize), border: s.borderTopStyle };
  });
  expect(r.h).toBeGreaterThanOrEqual(44);
  expect(r.w).toBeGreaterThanOrEqual(110);
  expect(r.font).toBeGreaterThanOrEqual(15);
  expect(r.border).toBe('solid');
  await expect(btn.locator('svg')).toHaveCount(1);
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
});
