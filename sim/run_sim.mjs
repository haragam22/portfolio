// F5 user simulation: N seeded browser journeys (default 1,000) against the built film site.
//   npm run build && node sim/run_sim.mjs [--users 1000] [--seed 2026] [--concurrency 8]
// Writes sim/out/results.json and prints a summary. See sim/users.md for personas and checks.
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? Number(process.argv[i + 1]) : d;
};
const USERS = arg('users', 1000);
const SEED = arg('seed', 2026);
const CONC = arg('concurrency', 8);
// --only 12,40: replay just those users (same seed, same journeys), to tell a bug from load.
const ONLY = (() => {
  const i = process.argv.indexOf('--only');
  return i > 0 ? process.argv[i + 1].split(',').map(Number) : null;
})();
const PORT = 30000 + (process.pid % 20000);
const BASE = `http://localhost:${PORT}`;

// Film order: [chapter id, title on the card]. The first three have no write-up yet (the coming note).
const CHAPTERS = [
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
const WRITTEN = ['karigar', 'sonicscript', 'gallasaathi', 'anchor', 'crescendo-defence', 'horizon'];
const PIXEL = (() => {
  const d = { ...devices['Pixel 7'] };
  delete d.defaultBrowserType;
  return d;
})();

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];

// Weights sum to 100: about 70 typical, 20 edge, 10 invalid.
const PERSONAS = [
  ['recruiter', 18],
  ['viewer', 12],
  ['phone', 14],
  ['client', 10],
  ['reader', 8],
  ['flyer', 3],
  ['reduced', 3],
  ['keyboard', 3],
  ['nowebgl', 3],
  ['edge', 16],
  ['invalid', 10],
];
function pickPersona(r) {
  let x = r() * 100;
  for (const [p, w] of PERSONAS) if ((x -= w) < 0) return p;
  return 'recruiter';
}

class Fail extends Error {}
const check = (cond, msg) => {
  if (!cond) throw new Fail(msg);
};
const text = async (loc) => (await loc.innerText()).trim();

/** Wait for a condition in the page, failing the user (not crashing) on timeout. */
async function until(page, fn, arg, ms, msg) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms });
  } catch {
    throw new Fail(msg);
  }
}

async function form(page, r, valid) {
  let payload = null;
  let sent = false;
  await page.route('https://api.web3forms.com/**', async (route) => {
    sent = true;
    payload = JSON.parse(route.request().postData() ?? '{}');
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
  });
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'));
  await page.goto(`${BASE}/work-with-me`);
  if (valid) {
    await page.getByLabel('Name').fill(`Sim User ${Math.floor(r() * 1e6)}`);
    await page.getByLabel('Email').fill(`sim${Math.floor(r() * 1e6)}@example.com`);
    if (r() < 0.3) await page.getByLabel(/Phone/).fill('+91 98765 43210');
    const need = page.locator('fieldset').nth(0).getByRole('radio');
    await need.nth(Math.floor(r() * (await need.count()))).check();
    const ext = page.locator('fieldset').nth(1).getByRole('radio');
    await ext.nth(Math.floor(r() * (await ext.count()))).check();
    if (r() < 0.5) {
      const t = page.getByLabel(/Timeline/);
      await t.selectOption({ index: Math.floor(r() * (await t.locator('option').count())) });
    }
    await page
      .getByLabel('Describe the project')
      .fill(
        pick(r, [
          'We need an AI agent that reads invoices and files them into our ledger.',
          'A red-team review of our support chatbot before launch, with a written report.',
          'हमें एक वेब ऐप चाहिए जो दुकान के ऑर्डर ट्रैक करे और ग्राहकों को संदेश भेजे।',
        ]),
      );
    await page.clock.setFixedTime(new Date('2026-12-13T10:00:20Z'));
    await page.getByRole('button', { name: 'Send enquiry' }).click();
    await page.locator('[data-hire-status]').getByText(/sent/i).waitFor({ timeout: 8000 });
    check(payload && payload.email && payload.name, 'payload missing fields');
  } else {
    const kind = Math.floor(r() * 3);
    if (kind === 1) await page.getByLabel('Email').fill('not-an-email');
    if (kind === 2) await page.getByLabel('Describe the project').fill('too short');
    await page.getByRole('button', { name: 'Send enquiry' }).click({ force: true });
    await page.waitForTimeout(300);
    check(!sent, 'an invalid enquiry was sent');
    check((await page.locator('[aria-invalid="true"]').count()) > 0 || kind === 0, 'no field marked invalid');
  }
}

const JOURNEYS = {
  // Lands on the home (stills: reduced motion), checks who this is, takes a résumé, looks at the work.
  async recruiter(page, r, ctx) {
    const t0 = Date.now();
    await page.goto(`${BASE}/`);
    const h1 = await text(page.getByRole('heading', { level: 1 }));
    check(h1.includes('Har Agam Deep Singh'), `home h1 is "${h1}"`);
    check(Date.now() - t0 < 10000, 'identity later than 10 s');
    const pdf = r() < 0.6 ? '/resume-genai.pdf' : '/resume-mlsec.pdf';
    const res = await ctx.request.get(`${BASE}${pdf}`);
    check(
      res.status() === 200 && (await res.body()).subarray(0, 4).toString() === '%PDF',
      `${pdf} not a PDF`,
    );
    await page.goto(`${BASE}/${r() < 0.5 ? 'about' : 'work'}`);
    if (page.url().endsWith('/work'))
      check((await page.locator('[data-dir-list] li').count()) === 6, 'work not six');
    else check((await page.locator('main').innerText()).includes('INNOVORTEX'), 'about lacks the awards');
  },
  // Desktop film: jumps to a chapter, reads the card, opens the write-up (or the coming note), Esc back.
  async viewer(page, r) {
    await page.goto(`${BASE}/`);
    await until(
      page,
      () => document.documentElement.dataset.film === 'on',
      null,
      20000,
      'film never turned on',
    );
    const [id, title] = pick(r, CHAPTERS);
    await page.locator(`[data-chapter="${id}"]`).click();
    await until(
      page,
      (t) => document.querySelector('[data-brief] h2')?.textContent?.trim().toLowerCase() === t.toLowerCase(),
      title,
      30000,
      `chapter ${id} never showed its card`,
    );
    const read = page.locator('[data-brief] [data-read]');
    await read.click();
    const dlg = page.locator('dialog[data-drawer]');
    await dlg.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await dlg.waitFor({ state: 'hidden', timeout: 5000 });
    check(await read.evaluate((e) => e === document.activeElement), 'focus not returned to Read');
  },
  // Phone: the 4:3 chapter player. Next plays to DEEPSIGHT, or the chapter list cuts to a project.
  async phone(page, r) {
    await page.goto(`${BASE}/`);
    await until(
      page,
      () => document.documentElement.dataset.film === 'phone',
      null,
      15000,
      'no phone player',
    );
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'phone page overflows',
    );
    const card = page.locator('[data-phone-card] h2');
    let want;
    if (r() < 0.4) {
      await page.locator('[data-phone-next]').click();
      want = 'DEEPSIGHT';
    } else {
      const [id, title] = pick(r, CHAPTERS);
      await page.locator('[data-phone-chapters]').selectOption(id);
      want = title;
    }
    await until(
      page,
      (t) => document.querySelector('[data-phone-card] h2')?.textContent?.trim() === t,
      want,
      40000,
      `phone card never reached ${want}`,
    );
    check((await text(card)) === want, 'phone card title');
    const read = page.locator('[data-phone-card] [data-phone-read]');
    if (await read.count()) {
      await read.click();
      await page.locator('dialog[data-drawer]').waitFor({ state: 'visible', timeout: 5000 });
      await page.keyboard.press('Escape');
    }
  },
  async client(page, r) {
    await form(page, r, true);
  },
  // Reads a case study from the directory.
  async reader(page, r) {
    await page.goto(`${BASE}/work`);
    const id = pick(r, WRITTEN);
    await page.locator(`[data-dir-list] a[href="/work/${id}"]`).first().click();
    await page.waitForURL(`**/work/${id}`);
    const h1 = await text(page.getByRole('heading', { level: 1 }));
    check(h1.length > 2, `case study ${id} has no title`);
    check((await page.locator('main').innerText()).length > 800, `case study ${id} is thin`);
  },
  // /fly: picks a world, waits for it (software WebGL here), moves to the next project, goes back.
  async flyer(page, r) {
    await page.goto(`${BASE}/fly`);
    const w = pick(r, ['1', '2', '3']);
    const btn = page.locator(`[data-world="${w}"]`);
    check(/\d+(\.\d)? MB/.test(await text(btn)), 'world size missing');
    await btn.click();
    await until(
      page,
      () => document.documentElement.dataset.fly === 'on',
      null,
      120000,
      `world ${w} never loaded`,
    );
    await page.locator('[data-fly-next]').click();
    check((await text(page.locator('[data-fly-status]'))) === 'Project 1 of 3.', 'Next project status');
    await page.locator('[data-fly-back]').click();
    await until(
      page,
      () => document.documentElement.dataset.fly === 'pick',
      null,
      5000,
      'Back did not return',
    );
  },
  // Reduced motion: stills, no film video ever requested.
  async reduced(page) {
    const videos = [];
    page.on('request', (q) => /\.mp4/.test(q.url()) && videos.push(q.url()));
    await page.goto(`${BASE}/`);
    await page.locator('[data-act] img').first().waitFor();
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(500);
    check(videos.length === 0, 'reduced motion fetched video');
  },
  // Keyboard only: skip link, then the form fields in order.
  async keyboard(page) {
    await page.goto(`${BASE}/work-with-me`);
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    check(/skip/i.test(first), `first Tab stop is "${first}"`);
    await page.keyboard.press('Enter');
    let reached = false;
    for (let k = 0; k < 15 && !reached; k++) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => document.activeElement?.getAttribute('name') === 'name');
    }
    check(reached, 'Name field not reachable by Tab');
  },
  async nowebgl(page) {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (id, ...rest) {
        return id === 'webgl2' ? null : orig.call(this, id, ...rest);
      };
    });
    await page.goto(`${BASE}/fly`);
    await until(
      page,
      () => document.documentElement.dataset.fly === 'off',
      null,
      10000,
      'no-WebGL not detected',
    );
    check((await page.locator('[data-act] img').count()) > 0, 'no stills without WebGL');
  },
  // Deep links, the prompt bar, the 404, narrow screens.
  async edge(page, r, ctx, opts) {
    const kind = Math.floor(r() * 5);
    if (kind === 0) {
      await page.goto(`${BASE}/#credits-h`);
      await page.locator('#credits-h').waitFor();
      check((await page.locator('[data-teams]').innerText()).includes('Byte Society'), 'credits teams');
    } else if (kind === 1) {
      await page.goto(`${BASE}/`);
      const input = page.getByLabel(/type a command/i);
      const id = pick(r, WRITTEN);
      await input.fill(`open ${id}`);
      await input.press('Enter');
      await page.waitForURL(`**/work/${id}`, { timeout: 8000 });
    } else if (kind === 2) {
      // The browser logs the page's own 404 as a console error: expected here, and only here.
      page.__allow404 = true;
      await page.goto(`${BASE}/${pick(r, ['nope', 'work/nope', 'fly/act9', 'a/b/c'])}`);
      check((await text(page.getByRole('heading', { level: 1 }))) === 'Nothing here.', '404 page');
    } else if (kind === 3) {
      await page.goto(`${BASE}/work?side=build&q=agents`);
      check(
        (await page.locator('[data-dir-list] li:visible').first().innerText()).includes('Karigar'),
        'shared filter',
      );
    } else {
      const page2 = page;
      await page2.setViewportSize({ width: 320, height: 640 });
      const path = pick(r, ['/', '/work', '/about', '/work-with-me', '/fly', '/work/anchor']);
      await page2.goto(`${BASE}${path}`);
      check(
        await page2.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${path} overflows at 320`,
      );
    }
    void ctx;
    void opts;
  },
  // Hostile URLs and inputs: nothing executes, defaults hold, bad forms never send.
  async invalid(page, r) {
    const kind = Math.floor(r() * 4);
    if (kind === 0) {
      await page.goto(
        `${BASE}/work?side=%3Cscript%3Ewindow.__pwned%3D1%3C%2Fscript%3E&domain=evil&q=${'x'.repeat(5000)}`,
      );
      check(!(await page.evaluate(() => window.__pwned)), 'script ran from the URL');
      await page.goto(`${BASE}/work?side=%3Cscript%3E&domain=evil`);
      check((await page.locator('[data-dir-list] li:visible').count()) === 6, 'junk filters not ignored');
    } else if (kind === 1) {
      await form(page, r, false);
    } else if (kind === 2) {
      await page.goto(`${BASE}/`);
      const input = page.getByLabel(/type a command/i);
      await input.fill(
        pick(r, [
          'rm -rf /',
          '<img src=x onerror="window.__pwned=1">',
          'open ../../etc/passwd',
          'eval 1',
          '',
        ]),
      );
      await input.press('Enter');
      await page.waitForTimeout(200);
      check((await page.locator('[data-prompt-out] img').count()) === 0, 'prompt rendered HTML');
      check(!(await page.evaluate(() => window.__pwned)), 'prompt ran script');
      check(new URL(page.url()).pathname === '/', 'junk command navigated');
    } else {
      await page.goto(
        `${BASE}/#${encodeURIComponent(pick(r, ['<img src=x onerror=alert(1)>', 'chapter-999', '../../', '%00']))}`,
      );
      await page.getByRole('heading', { level: 1 }).waitFor();
      check(!(await page.evaluate(() => window.__pwned)), 'hash ran script');
    }
  },
};

const OPTS = {
  // Motion is on only where the film is the point; elsewhere reduced motion, so the film never
  // moves elements under a scripted click.
  viewer: { viewport: { width: 1440, height: 810 }, reducedMotion: 'no-preference' },
  phone: { ...PIXEL, reducedMotion: 'no-preference' },
  flyer: { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' },
};

// At most one software-WebGL (/fly) user at a time: on one shared CPU, several starve every browser's
// frames (a click then waits seconds for two steady frames), which says nothing about a visitor, who
// has the machine to themselves. Nobody is skipped; flyers queue.
let flyLock = Promise.resolve();
async function runUser(browser, i) {
  const r0 = rng(SEED * 100003 + i);
  if (pickPersona(r0) === 'flyer') {
    let free;
    const prev = flyLock;
    flyLock = new Promise((res) => (free = res));
    await prev;
    try {
      return await runUserNow(browser, i);
    } finally {
      free();
    }
  }
  return runUserNow(browser, i);
}
async function runUserNow(browser, i) {
  const r = rng(SEED * 100003 + i);
  const persona = pickPersona(r);
  const opts = OPTS[persona] ?? { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' };
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  const foreign = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (q) => {
    const u = new URL(q.url());
    if (u.hostname !== 'localhost' && u.protocol !== 'data:' && u.protocol !== 'blob:')
      foreign.push(u.origin);
  });
  const t0 = Date.now();
  let outcome = 'ok';
  let detail = '';
  try {
    await JOURNEYS[persona](page, r, ctx, opts);
    const real = page.__allow404 ? errors.filter((e) => !/status of 404/.test(e)) : errors;
    if (real.length) throw new Fail(real[0]);
    const bad = foreign.filter((o) => o !== 'https://api.web3forms.com');
    if (bad.length) throw new Fail(`foreign request ${bad[0]}`);
  } catch (e) {
    outcome = e instanceof Fail ? 'fail' : 'crash';
    detail = String(e.message ?? e)
      .split('\n')[0]
      .slice(0, 240);
  }
  const ms = Date.now() - t0;
  await ctx.close();
  return { i, persona, outcome, detail, ms };
}

const server = spawn(process.execPath, ['scripts/serve-dist.mjs', String(PORT)], { stdio: 'ignore' });
try {
  for (let k = 0; k < 100; k++) {
    try {
      if ((await fetch(`${BASE}/`)).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((res) => setTimeout(res, 100));
  }
  const browser = await chromium.launch();
  const results = [];
  let next = 0;
  const t0 = Date.now();
  await Promise.all(
    Array.from({ length: CONC }, async () => {
      const ids = ONLY ?? Array.from({ length: USERS }, (_, k) => k);
      while (next < ids.length) {
        const i = ids[next++];
        results.push(await runUser(browser, i));
        if (results.length % 100 === 0)
          console.log(`${results.length}/${USERS} users, ${Math.round((Date.now() - t0) / 1000)} s`);
      }
    }),
  );
  await browser.close();
  results.sort((a, b) => a.i - b.i);
  mkdirSync('sim/out', { recursive: true });
  writeFileSync('sim/out/results.json', JSON.stringify(results, null, 1));
  const pct = (xs, p) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] ?? 0;
  };
  const by = {};
  for (const x of results) {
    by[x.persona] ??= { n: 0, fail: 0, crash: 0 };
    by[x.persona].n++;
    if (x.outcome !== 'ok') by[x.persona][x.outcome]++;
  }
  const clusters = {};
  for (const x of results.filter((y) => y.outcome !== 'ok')) {
    const key = `${x.persona}: ${x.detail.replace(/\d+/g, '#').slice(0, 120)}`;
    clusters[key] = (clusters[key] ?? 0) + 1;
  }
  console.log(
    JSON.stringify(
      {
        users: results.length,
        seed: SEED,
        ok: results.filter((x) => x.outcome === 'ok').length,
        fail: results.filter((x) => x.outcome === 'fail').length,
        crash: results.filter((x) => x.outcome === 'crash').length,
        p50_ms: pct(
          results.map((x) => x.ms),
          50,
        ),
        p95_ms: pct(
          results.map((x) => x.ms),
          95,
        ),
        by_persona: by,
        clusters,
      },
      null,
      1,
    ),
  );
} finally {
  server.kill();
}
