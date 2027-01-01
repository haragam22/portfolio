// Sets every title of the trailer in the site's own faces and colours, as transparent PNGs, and the
// thumbnail over a real frame of the film. The browser sets the Devanagari, so its conjuncts are shaped.
//   node trailer/scripts/type.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';

const token = (name) =>
  readFileSync('src/styles/tokens.css', 'utf8').match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))[1];
const uri = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const mono = 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2';

const css = `
@font-face { font-family: Domitian; src: url(${uri('src/styles/fonts/domitian-roman.woff2', 'font/woff2')}); }
@font-face { font-family: Mono; src: url(${uri(mono, 'font/woff2')}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1920px; height: 1080px; position: relative; overflow: hidden; background: transparent;
  color: ${token('text')}; font: 400 40px/1.25 Domitian; }
.mid { position: absolute; inset: 138px 0; display: grid; place-content: center; justify-items: center; text-align: center; }
/* An even veil of the page's black over the picture, so type reads on bright sky and water. */
.veil { position: absolute; inset: 138px 0; background: rgb(8 7 6 / .34); }
.question { font-size: 92px; }
.act { position: absolute; left: 96px; bottom: 206px; line-height: 1; font-size: 124px; letter-spacing: .06em; }
.act b { font-weight: 400; color: ${token('accent')}; }
.bar { position: absolute; inset: 942px 96px 0; display: flex; align-items: center; justify-content: space-between; }
.mono { font: 400 44px/1 Mono; color: ${token('text')}; }
.word { font-size: 68px; line-height: 1; }
.name { font-size: 188px; line-height: 1; letter-spacing: .14em; margin-right: -.14em; }
.deva { font: 400 66px/1.4 'Nirmala UI'; color: ${token('accent')}; }
.line { font-size: 52px; }
.by { font-size: 46px; }
.url { font: 400 50px/1 Mono; color: ${token('accent')}; margin-top: 26px; }
.at { position: absolute; left: 0; right: 0; text-align: center; }
.thumb { background-size: 1920px 1080px; }
.shade { position: absolute; inset: 0; background: linear-gradient(rgb(8 7 6 / 0) 45%, rgb(8 7 6 / .78)); }
`;
const act = (n, t) => `<div class="veil"></div><p class="act"><b>${n}</b> — ${t}</p>`;
const project = (t) => `<div class="bar"><p class="mono">${t}</p></div>`;
const word = (w, m) => `<div class="bar"><p class="word">${w}</p><p class="mono">${m}</p></div>`;

const cards = {
  question: `<div class="veil"></div><div class="mid"><p class="question">What if a portfolio was a film?</p></div>`,
  act1: act('I', 'BUILDS'),
  act2: act('II', 'AGENTS'),
  act3: act('III', 'SECURITY'),
  'p-deepsight': project('DEEPSIGHT'),
  'p-jal-drishti': project('Jal Drishti'),
  'p-markettrace': project('MarketTrace'),
  'p-karigar': project('Karigar'),
  'p-sonicscript': project('SonicScript'),
  'p-anchor': project('Anchor'),
  explore: word('Explore.', 'Fly, live in the browser'),
  interact: word('Interact.', 'Terminal'),
  discover: word('Discover.', 'Case studies and work'),
  'end-name': `<div class="at" style="top:268px"><p class="name">AVYAKT</p><p class="deva" lang="hi">अव्यक्त</p></div>`,
  'end-line': `<div class="at" style="top:604px"><p class="line">A cinematic engineering portfolio.</p></div>`,
  'end-credit': `<div class="at" style="top:716px"><p class="by">Har Agam Deep Singh</p><p class="url">haragam.dev</p></div>`,
};

const out = 'trailer/source/type';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
mkdirSync('trailer/output', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const set = async (html) => {
  await page.setContent(`<style>${css}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
};
for (const [name, html] of Object.entries(cards)) {
  await set(html);
  await page.screenshot({ path: `${out}/${name}.png`, omitBackground: true });
}
// Thumbnail: Act I, 2.75 s, the full 16:9 render.
await page.close();
const big = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 4 / 3 });
await big.setContent(`<style>${css}</style>
<div class="thumb" style="position:absolute;inset:0;background-image:url(${uri('film/act1/f0067.png', 'image/png')})"></div>
<div class="shade"></div>
<div class="at" style="top:800px"><p class="name" style="font-size:168px">AVYAKT</p></div>`);
await big.evaluate(() => document.fonts.ready);
await big.screenshot({ path: 'trailer/output/avyakt-thumbnail.png' });
await browser.close();
console.log(`${Object.keys(cards).length} cards, thumbnail`);
