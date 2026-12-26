// Renders public/og.png (1200x630) from the built fonts. Run: node scripts/og.mjs (after npm run build).
import { chromium } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const astro = resolve('dist/_astro');
const font = (prefix) => {
  const file = readdirSync(astro).find((f) => f.startsWith(prefix) && f.endsWith('.woff2'));
  if (!file) throw new Error(`run npm run build first: no ${prefix} font in dist/_astro`);
  return `data:font/woff2;base64,${readFileSync(join(astro, file)).toString('base64')}`;
};
const html = `<!doctype html><html><head><style>
@font-face{font-family:G;src:url(${font('domitian-roman')})}
@font-face{font-family:M;src:url(${font('jetbrains-mono-latin-400')})}
body{margin:0;width:1200px;height:630px;background:#080706;color:#ede7dd;font-family:G;display:grid;grid-template-columns:1fr 1fr;position:relative}
.l{grid-column:1/-1;padding:72px 80px 0;align-self:start}
h1{margin:0;font-weight:400;font-size:72px;line-height:1.08;letter-spacing:-0.015em}
h1 span{display:block}.d{color:#a8a093}
.f{position:absolute;left:80px;right:80px;bottom:64px;display:flex;justify-content:space-between;font-family:M;font-size:24px;color:#a8a093;border-top:1px solid #2d2b28;padding-top:24px}
</style></head><body><div class="l"><h1><span>I build AI agents.</span><span class="d">Then I make them hard to break.</span></h1></div>
<div class="f"><span>Har Agam Deep Singh</span><span>haragam.dev</span></div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
console.log('wrote public/og.png');
