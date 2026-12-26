import { expect, test } from '@playwright/test';

test('each flagship shows its problem, contribution and one real artifact, and still filters', async ({
  page,
}) => {
  await page.goto('/work#tier-flagship');
  const tier = page.locator('[data-tier="flagship"]');
  await expect(tier.locator('li[data-id]')).toHaveCount(3);
  for (const id of ['anchor', 'karigar', 'sonicscript']) {
    const item = tier.locator(`[data-id="${id}"]`);
    await expect(item.locator('dt')).toHaveText(['Problem', 'My contribution', 'Topics']);
    await expect(item.locator(`[data-evidence="${id}"]`)).toBeVisible();
  }
  // Rich entries stay with the flagships: the other levels keep one compact row each.
  await expect(page.locator('[data-tier]:not([data-tier="flagship"]) [data-evidence]')).toHaveCount(0);
  await page.locator('#dir-q').fill('SonicScript');
  await expect(tier.locator('[data-id="anchor"]')).toBeHidden();
  await expect(tier.locator('[data-id="sonicscript"] pre')).toBeVisible();
  await expect(page).toHaveURL(/q=SonicScript/i);
});

test('Anchor shows internal and external results together, on /work and atop its case study', async ({
  page,
}) => {
  for (const path of ['/work', '/work/anchor']) {
    await page.goto(path);
    const chart = page.locator('[data-evidence="anchor"]');
    for (const t of ['127/132', '31/132', '0.998', '0.556', '20/200', '17/200', '0.622', 'InjecAgent'])
      await expect(chart, path).toContainText(t);
    await expect(chart).toContainText('open research problem');
    // Only the documents were held out of the 132; the unseen style is its own, weaker result.
    await expect(chart).toContainText('A style it never saw: 12 of 22');
    // The bars are drawn from the same counts the text states.
    const widths = await chart.locator('.track').evaluateAll((tracks) =>
      tracks.map((t) => {
        const bar = t.firstElementChild;
        return bar ? bar.getBoundingClientRect().width / t.getBoundingClientRect().width : 0;
      }),
    );
    for (const [i, want] of [127 / 132, 31 / 132, 20 / 200, 17 / 200].entries())
      expect(widths[i], `${path} bar ${i}`).toBeCloseTo(want, 2);
    await expect(page.getByRole('link', { name: 'Replay demo' }).first()).toBeVisible();
  }
  const figure = await page.locator('[data-evidence="anchor"]').boundingBox();
  const problem = await page.getByRole('heading', { name: 'Problem' }).boundingBox();
  expect(figure?.y).toBeLessThan(problem?.y ?? 0);
});

test('project images load and the SonicScript sample plays only when asked', async ({ page }) => {
  const audio: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) audio.push(r.url());
  });
  await page.goto('/work', { waitUntil: 'networkidle' });
  for (const img of await page.locator('[data-evidence] img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(600);
  }
  expect(audio).toEqual([]);
  const player = page.locator('[data-evidence="sonicscript"] audio');
  await player.evaluate((a: HTMLAudioElement) => ((a.muted = true), a.play()));
  await expect.poll(() => player.evaluate((a: HTMLAudioElement) => a.duration)).toBeGreaterThan(2);
  expect(audio.length).toBeGreaterThan(0);
});

test('research claims stay inside what was measured', async ({ page }) => {
  await page.goto('/work/karigar');
  await expect(page.locator('main')).toContainText('not casting accuracy');
  await page.goto('/work/crescendo-defence');
  await expect(page.locator('main')).toContainText('4 of 12');
  await expect(page.locator('main')).toContainText('There are no defended numbers yet');
  await page.goto('/work/horizon');
  await expect(page.locator('main')).toContainText('not a measured warning time');
  await expect(page.locator('main')).toContainText('labelled MOCK');
  // Every reuse of the summary: the directory, Fly, the home stills and the page description.
  for (const path of ['/work', '/fly', '/'])
    expect(await page.goto(path).then(() => page.content()), path).toContain(
      'exploring attack risk over a 20-minute forecast horizon',
    );
});

test('team projects say what the owner did and link to where it can be checked', async ({ page }) => {
  for (const id of ['anchor', 'karigar', 'horizon']) {
    await page.goto(`/work/${id}`);
    await expect(page.getByRole('heading', { name: 'My contribution' })).toBeVisible();
    await expect(page.locator('.prose a[href*="/commits/main"]')).toHaveCount(1);
  }
});
