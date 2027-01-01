import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { rm } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { assertFormKey, siteUrl } from './src/lib/env';

// Fail a Cloudflare Pages build early if the Work with me key is missing (technical.md §5).
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env };
assertFormKey(env);

export default defineConfig({
  site: siteUrl({ SITE_URL: env.SITE_URL || 'https://www.haragam.dev' }),
  output: 'static',
  // CSS is small (about 3 KB gzip per page); inlining removes two render-blocking requests.
  build: { inlineStylesheets: 'always' },
  integrations: [
    react(),
    {
      // public/ is copied wholesale; the dots' ML artifacts (public/data/) stay in the repo for the
      // tests and later work, but no page uses them, so they are not shipped (spec §2 non-goals).
      name: 'drop-unshipped-data',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          await rm(new URL('data/', dir), { recursive: true, force: true });
        },
      },
    },
  ],
  vite: {
    // Keep every script an external file so CSP script-src 'self' holds (no inline scripts).
    build: { assetsInlineLimit: 0 },
  },
});
