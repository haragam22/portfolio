import { expect, test, type Page, type Route } from '@playwright/test';

// Gate (Phase 2): the Work with me form shows sending/sent/error states with the service mocked;
// "sent" only on a success response; honeypot and minimum fill time enforced. The real
// Web3Forms endpoint is never called from tests: every request to it is intercepted.

const ENDPOINT = 'https://api.web3forms.com/submit';
const T0 = Date.parse('2026-12-10T10:00:00Z');

async function fill(page: Page) {
  await page.getByLabel('Name').fill('Test Visitor');
  await page.getByLabel('Email').fill('visitor@example.com');
  await page.getByRole('radio', { name: 'Web app' }).check();
  await page.getByRole('radio', { name: 'MVP' }).check();
  await page.getByLabel('Describe the project').fill('A small web app that tracks orders for my shop.');
}

async function openForm(page: Page, handler: (route: Route) => Promise<void>) {
  const calls: string[] = [];
  await page.route(`${ENDPOINT}**`, async (route) => {
    calls.push(route.request().postData() ?? '');
    await handler(route);
  });
  // Date.now() is pinned (timers keep running), so the 3 s fill check is deterministic.
  await page.clock.setFixedTime(T0);
  await page.goto('/work-with-me');
  return calls;
}

test('shows field errors and sends nothing when invalid', async ({ page }) => {
  const calls = await openForm(page, (r) => r.fulfill({ json: { success: true } }));
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('[data-err="name"]')).toHaveText('Please enter your name.');
  await expect(page.locator('[data-err="description"]')).not.toBeEmpty();
  await expect(page.getByLabel('Name')).toBeFocused();
  await expect(page.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true');
  expect(calls).toEqual([]);
});

test('sent only after a success response, with the right payload', async ({ page }) => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((r) => (release = r));
  const calls = await openForm(page, async (route) => {
    await gate;
    await route.fulfill({ json: { success: true } });
  });
  await fill(page);
  await page.clock.setFixedTime(T0 + 5000);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  const status = page.locator('[data-hire-status]');
  await expect(status).toHaveText('Sending your enquiry.');
  await expect(page.getByRole('button', { name: 'Sending' })).toBeDisabled();
  release();
  await expect(status).toHaveText('Sent. Thank you, I will reply by email.');
  expect(calls).toHaveLength(1);
  const body = JSON.parse(calls[0] ?? '{}') as Record<string, string>;
  expect(body.email).toBe('visitor@example.com');
  expect(body.need).toBe('Web app');
  expect(body.access_key).toBe('e2e-test-key');
});

test('service failure shows an error with the email fallback, never "sent"', async ({ page }) => {
  await openForm(page, (r) => r.fulfill({ status: 500, body: 'down' }));
  await fill(page);
  await page.clock.setFixedTime(T0 + 5000);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  const status = page.locator('[data-hire-status]');
  await expect(status).toContainText('did not go through');
  await expect(status).toContainText('haragam.22@gmail.com');
  await expect(status).not.toContainText('Sent.');
});

test('success:false from the service is an error', async ({ page }) => {
  await openForm(page, (r) => r.fulfill({ json: { success: false, message: 'bad key' } }));
  await fill(page);
  await page.clock.setFixedTime(T0 + 5000);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('[data-hire-status]')).toContainText('did not go through');
});

test('network failure is an error', async ({ page }) => {
  await openForm(page, (r) => r.abort('failed'));
  await fill(page);
  await page.clock.setFixedTime(T0 + 5000);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('[data-hire-status]')).toContainText('did not go through');
});

test('filled honeypot is never sent', async ({ page }) => {
  const calls = await openForm(page, (r) => r.fulfill({ json: { success: true } }));
  await fill(page);
  await page.locator('input[name="website"]').fill('http://spam.example', { force: true });
  await page.clock.setFixedTime(T0 + 5000);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('[data-hire-status]')).toContainText('did not go through');
  expect(calls).toEqual([]);
});

test('submitting within 3 s is blocked', async ({ page }) => {
  const calls = await openForm(page, (r) => r.fulfill({ json: { success: true } }));
  await fill(page);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('[data-hire-status]')).toContainText('That was quick');
  expect(calls).toEqual([]);
});

test('the form is the only request to another origin', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? 'http://localhost:4322').origin;
  const foreign: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol !== 'data:' && u.origin !== origin) foreign.push(u.origin);
  });
  await openForm(page, (r) => r.fulfill({ json: { success: true } }));
  await fill(page);
  await page.clock.setFixedTime(T0 + 5000);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('[data-hire-status]')).toContainText('Sent.');
  expect([...new Set(foreign)]).toEqual(['https://api.web3forms.com']);
});

test('invalid fields are highlighted and focus stays visible on them', async ({ page }) => {
  await openForm(page, (r) => r.fulfill({ json: { success: true } }));
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  const email = page.getByLabel('Email');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  expect(await email.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('2px');
  const name = page.getByLabel('Name');
  await expect(name).toBeFocused();
  const outline = await name.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
});

test('without JavaScript the form cannot submit and nothing typed reaches the URL', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/work-with-me');
  await expect(page.locator('[data-hire-form]')).toHaveAttribute('method', 'post');
  await expect(page.getByRole('button', { name: 'Send enquiry' })).toBeDisabled();
  await page.getByLabel('Name').fill('Alice Example');
  await page.getByLabel('Name').press('Enter');
  expect(page.url()).not.toContain('Alice');
  await ctx.close();
});

test('if the form script fails to load, the button stays disabled', async ({ page }) => {
  await page.route('**/_astro/work-with-me*.js', (r) => r.abort());
  await page.goto('/work-with-me');
  await expect(page.getByRole('button', { name: 'Send enquiry' })).toBeDisabled();
});

/** Spread of brightness in a PNG (0 = one flat colour), decoded in the page. */
async function spread(page: Page, png: Buffer): Promise<number> {
  return page.evaluate(async (b64) => {
    // The page's CSP forbids fetching data: URLs, so build the blob from the bytes.
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const g = c.getContext('2d');
    if (!g) return 0;
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
    let lo = 255;
    let hi = 0;
    for (let i = 0; i < d.length; i += 4) {
      const y = ((d[i] ?? 0) + (d[i + 1] ?? 0) + (d[i + 2] ?? 0)) / 3;
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    return hi - lo;
  }, png.toString('base64'));
}

for (const viewport of [
  { width: 1896, height: 1027 },
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`at ${viewport.width}x${viewport.height} nothing paints over the form's fields`, async ({ page }) => {
    // The owner saw the page header's full-width band (a box-shadow, which hit-testing ignores)
    // paint over Name, Email and Phone on a wide screen. So look at the pixels: each field must
    // show its border, not one flat fill.
    await page.setViewportSize(viewport);
    await page.goto('/work-with-me');
    const fields = page.locator(
      'form[data-hire-form] :is(input[type=text], input[type=email], input[type=tel], select, textarea):not(.trap *)',
    );
    const n = await fields.count();
    expect(n).toBeGreaterThanOrEqual(6);
    for (let i = 0; i < n; i++) {
      const f = fields.nth(i);
      await f.scrollIntoViewIfNeeded();
      expect(await spread(page, await f.screenshot()), `field ${i}`).toBeGreaterThan(20);
    }
  });
}
