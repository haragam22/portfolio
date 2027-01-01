import { defineConfig, devices } from '@playwright/test';

// Fresh build every run; scripts/serve-dist.mjs applies public/_headers (real CSP).
// Each run picks its own port (set once in the main process, inherited by workers via the
// environment), so two suites can run at the same time without a port clash.
process.env.E2E_PORT ??= String(20000 + (process.pid % 20000));
const PORT = Number(process.env.E2E_PORT);
const soundAnswered = (port: number) => ({
  cookies: [],
  origins: [{ origin: `http://localhost:${port}`, localStorage: [{ name: 'avyakt-sound', value: 'off' }] }],
});

export default defineConfig({
  testDir: 'tests/e2e',
  // Per-run artefact folder, so a concurrent run cannot wipe this run's traces.
  outputDir: `test-results/run-${PORT}`,
  fullyParallel: true,
  workers: Number(process.env.AVYAKT_TEST_WORKERS ?? 3),
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  // Reduced motion by default: the film (F3) moves under tests that are about something else.
  // Tests of the film itself turn motion back on.
  // Every test starts as a visitor who already answered the sound question with "off" (2026-12-14),
  // so the question card does not cover pages under test; the question's own tests clear this.
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    reducedMotion: 'reduce',
    storageState: soundAnswered(PORT),
  },
  projects: [
    // A frame-time comparison needs exclusive use of the renderer.
    {
      name: 'frame-timing',
      testMatch: /film\.spec\.ts/,
      grep: /ambient glow costs/,
      use: devices['Desktop Chrome'],
    },
    {
      name: 'chromium',
      dependencies: ['frame-timing'],
      grepInvert: /ambient glow costs/,
      use: devices['Desktop Chrome'],
    },
    // Cross-browser smoke (Phase 9): the same core flows in Firefox and WebKit.
    {
      name: 'firefox',
      dependencies: ['frame-timing'],
      use: { ...devices['Desktop Firefox'] },
      testMatch: /xbrowser\.spec\.ts/,
    },
    // WebKit applies the CSP's upgrade-insecure-requests to http://localhost (Chromium and Firefox
    // exempt it), so every asset fails over plain http. It uses a second local server that drops only
    // that directive (scripts/serve-dist.mjs forLocalHttp); the live site is https, and the exact
    // header CSP is tested in Chromium (shell.spec.ts).
    {
      name: 'webkit',
      dependencies: ['frame-timing'],
      use: {
        ...devices['Desktop Safari'],
        baseURL: `http://localhost:${PORT + 1}`,
        storageState: soundAnswered(PORT + 1),
      },
      testMatch: /xbrowser\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: `npm run build && node scripts/serve-dist.mjs ${PORT}`,
      // A fixed test key: e2e never depends on .env, so CI and local runs build the same form.
      // Web3Forms is always mocked in tests; this key is never sent anywhere real.
      env: { PUBLIC_WEB3FORMS_KEY: 'e2e-test-key', PUBLIC_ANALYTICS_EVENTS: 'true' },
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: `node scripts/serve-dist.mjs ${PORT + 1}`,
      env: { SERVE_HTTP_LOCAL: '1' },
      port: PORT + 1,
      reuseExistingServer: false,
    },
  ],
});
