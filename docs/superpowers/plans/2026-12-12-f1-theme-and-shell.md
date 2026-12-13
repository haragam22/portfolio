# F1 — Theme and shell (phones first-class) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every page wears the film's look (palette, serif, letterbox motif), works at phone widths, and nothing shipped imports the dots/story/space/lab UI; `/` becomes the server-rendered skeleton the film will enhance in F3.

**Architecture:** Retheme by changing token values (names kept, so kept-but-unshipped code still resolves), add a self-hosted Palatino-style serif, rebuild `/` from three small Astro components (acts, credits, actions) that F3 reuses as the stills/no-JS base, add a `/fly` placeholder page that F4 replaces, redirect `/space` there, and delete the shipped UI for story/space/lab with a test that guards against re-importing it.

**Tech Stack:** Astro 7 (static), TypeScript, Vitest, Playwright (+ axe), fontTools (one-off subsetting), Cloudflare Pages `_headers`/`_redirects`.

**Spec:** `docs/superpowers/specs/2026-12-12-film-site-design.md` (§3, §5.1, §5.4, §5.7 "Every page responsive", §7). Phase entry: `docs/implementation.md` → Phase F1.

## Global Constraints

- CSP in `public/_headers` is not changed; `tests/unit/headers.test.ts` stays green. No inline scripts, no third-party requests (fonts self-hosted, `font-src 'self'`).
- Colours and durations only in `src/styles/tokens.css` (enforced by `tests/unit/tokens.test.ts`).
- Film palette: ink `#ede7dd`, dim `#a8a093`, accent `#ffd08a`, panel `#0d0c0b`, hairline `rgba(237,231,221,.16)` over a near-black stage; text on accent is `#111111`.
- Type: the film's serif (Palatino-style, free licence, self-hosted) for display and body; JetBrains Mono for small labels/data only. Instrument Sans is removed.
- Nav: wordmark + Work, About, Work with me, Fly; "Download résumé" (→ `/resume-mlsec.pdf`) is the one filled action, top-right. The GenAI résumé stays linked on About and in the footer.
- Phones: at 360, 390, 414, 768 px wide (portrait) and their landscape counterparts: no horizontal scroll, tap targets ≥ 44 px, body text ≥ 16 px.
- No metric, award or claim that is not in `content/` or `resume/`. Credits copy is taken verbatim from the approved prototype (`.superpowers/film/film-scroll.html`, lines 112–131), which was drawn from `resume/`.
- Projects without a write-up (`deepsight`, `jal-drishti`, `project-3`) never link to `/work/<id>` and never appear in `/work`.
- Git: never commit. Each task ends by **staging** (`git add`) its files; the owner commits after `/quiz`.
- Docs change in the same task as the code (decisions, flow, testing, STATUS).

## Review Focus

- A long title or the six nav items at 360 px wide push the page sideways → no horizontal scroll on any page at any listed width (Task 7 `responsive.spec.ts`).
- Old shared links (`/space?q=agent-security&sel=anchor`, `/space/`) → land on `/fly` with a 301, not a 404 (Task 3 `serveDist.test.ts` + `shell.spec.ts`).
- A visitor types `tour` or `share` into the prompt from habit → a plain "Unknown command" line, and `help` no longer lists them (Task 4 `prompt.test.ts`).
- Keyboard focus on the amber résumé button → a focus ring that is visible against amber (Task 6 `shell.spec.ts`).
- A home link to a project without a write-up → no link at all, never a 404 (Task 5 `home.spec.ts`).

---

### Task 1: Film palette in the tokens

**Files:**
- Modify: `src/styles/tokens.css`
- Test: `tests/unit/tokens.test.ts`

**Interfaces:**
- Produces: tokens `--bg` (stage), `--bg-2` (panel `#0d0c0b`), `--text` (`#ede7dd`), `--muted` (`#a8a093`), `--line` (hairline pre-blended onto `--bg`, 6-digit hex), `--line-2`, `--edge`, `--faint`, `--accent` (`#ffd08a`), `--on-accent` (`#111111`), `--band-ratio: 2.39`. Kept for unshipped code: `--signal`, `--contam`, `--defense`.

- [ ] **Step 1: Write the failing tests** in `tests/unit/tokens.test.ts`: add `--accent` and `--on-accent` to the colour-token list; add a `contrast(hexA, hexB)` helper (WCAG relative luminance) and:

```ts
it.each([
  ['--text', '--bg', 4.5], ['--muted', '--bg', 4.5], ['--accent', '--bg', 4.5],
  ['--text', '--bg-2', 4.5], ['--muted', '--bg-2', 4.5],
  ['--on-accent', '--accent', 4.5], ['--edge', '--bg', 3],
])('%s on %s has contrast ≥ %d', (fg, bg, min) => {
  expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(min);
});
it('uses the film palette', () => {
  expect(token('--text')).toBe('#ede7dd');
  expect(token('--muted')).toBe('#a8a093');
  expect(token('--accent')).toBe('#ffd08a');
  expect(token('--bg-2')).toBe('#0d0c0b');
});
```

(`token(name)` reads the `#rrggbb` value out of `tokens.css`, lower-cased.)

- [ ] **Step 2: Run** `npx vitest run tests/unit/tokens.test.ts`. Expected: FAIL (missing `--accent`, old palette).

- [ ] **Step 3: Implement** in `tokens.css`: set the values above; `--bg` a warm near-black (start `#080706`); `--line` = hairline blended on `--bg` (≈ `#2d2b28`); `--line-2` a step lighter; `--edge` the darkest value that still passes 3:1; `--f-display: 'Domitian', 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif` (the face itself lands in Task 2); update the header comment (direction is now the film; `docs/idea.md §7` reference replaced by the spec path).

- [ ] **Step 4: Run** `npx vitest run tests/unit/tokens.test.ts`. Expected: PASS.

- [ ] **Step 5: Stage** `git add src/styles/tokens.css tests/unit/tokens.test.ts`

---

### Task 2: Self-hosted serif; Instrument Sans removed

**Files:**
- Create: `src/styles/fonts/domitian-roman.woff2`, `domitian-italic.woff2`, `domitian-bold.woff2`, `src/styles/fonts/OFL.txt`
- Modify: `src/styles/global.css` (imports, `@font-face`), `src/layouts/Base.astro` (preload), `package.json` + `package-lock.json` (drop `@fontsource/instrument-sans`), `docs/decisions.md`
- Test: `tests/unit/fonts.test.ts` (new), `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces: font family name `'Domitian'` (400 roman, 400 italic, 700 bold), used via `--f-display`.

Font pick (builder's call per spec §5.1): **Domitian** (Palatino design via URW Palladio, SIL OFL 1.1, CTAN `fonts/domitian`). If the download or licence check fails, use **TeX Gyre Pagella** (GUST Font License) with the same file names and record the switch.

- [ ] **Step 1: Write the failing tests.** `tests/unit/fonts.test.ts`:

```ts
it.each(['roman', 'italic', 'bold'])('ships domitian-%s.woff2 under 60 KB', (w) => {
  const s = statSync(`src/styles/fonts/domitian-${w}.woff2`);
  expect(s.size).toBeLessThan(60 * 1024);
});
it('ships the OFL licence beside the fonts', () => {
  expect(readFileSync('src/styles/fonts/OFL.txt', 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
});
it('no longer loads Instrument Sans', () => {
  expect(readFileSync('src/styles/global.css', 'utf8')).not.toMatch(/instrument-sans/i);
  expect(JSON.parse(readFileSync('package.json', 'utf8')).dependencies).not.toHaveProperty('@fontsource/instrument-sans');
});
```

In `shell.spec.ts`: `test('body text renders in the film serif', …)`: on `/`, after `document.fonts.ready`, `document.fonts.check('16px Domitian')` is `true` and `getComputedStyle(document.body).fontFamily` starts with `Domitian`.

- [ ] **Step 2: Run** `npx vitest run tests/unit/fonts.test.ts`. Expected: FAIL (files missing).

- [ ] **Step 3: Get and subset the font** (one-off; untrusted download goes in its own empty folder under `$CLAUDE_JOB_DIR/tmp/font-dl/`): download `https://mirrors.ctan.org/fonts/domitian.zip`, read its licence file (must be OFL 1.1), then in a throwaway venv in `$CLAUDE_JOB_DIR/tmp/fontvenv` install `fonttools brotli` and run for each of Roman/Italic/Bold:

```bash
pyftsubset Domitian-Roman.otf --flavor=woff2 --layout-features='kern,liga,onum,lnum' \
  --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20B9,U+2192,U+2212' \
  --output-file=src/styles/fonts/domitian-roman.woff2
```

Copy the licence to `OFL.txt`. Record the exact command and source URL in a `docs/decisions.md` entry ("Film serif: Domitian, self-hosted", why, alternatives: TeX Gyre Pagella, system Palatino stack which Android lacks).

- [ ] **Step 4: Wire it.** In `global.css`: remove the two `@fontsource/instrument-sans` imports, keep JetBrains Mono; add three `@font-face` rules (`font-family: 'Domitian'`, `font-display: swap`, `src: url('./fonts/domitian-roman.woff2') format('woff2')` etc.). In `Base.astro`: `import serifUrl from '../styles/fonts/domitian-roman.woff2?url'` and `<link rel="preload" as="font" type="font/woff2" crossorigin href={serifUrl} />`. Run `npm uninstall @fontsource/instrument-sans`.

- [ ] **Step 5: Run** `npx vitest run tests/unit/fonts.test.ts && npx playwright test tests/e2e/shell.spec.ts --project=chromium -g "film serif"`. Expected: PASS. Also open one built page and compare a heading against `.superpowers/film/shots/` frames by eye; note the result in the decision entry.

- [ ] **Step 6: Stage** the font files, `global.css`, `Base.astro`, `package.json`, `package-lock.json`, the tests and `docs/decisions.md`.

---

### Task 3: `/space` → `/fly` redirect, served locally like Cloudflare; sitemap

**Files:**
- Create: `public/_redirects`
- Modify: `scripts/serve-dist.mjs`, `src/pages/sitemap.xml.ts`
- Test: `tests/unit/serveDist.test.ts`, `tests/unit/headers.test.ts`, `tests/e2e/dist.spec.ts`, `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces (`scripts/serve-dist.mjs`): `export function parseRedirects(text: string): Array<{ from: string; to: string; status: number }>` and the server answering a matching path with that status and `Location: <to><original query>` before any file lookup.

- [ ] **Step 1: Write the failing tests.**
  - `serveDist.test.ts`: `parseRedirects('/space /fly 301\n/space/ /fly 301\n# c\n')` returns two rules with status 301; a blank or comment line is skipped; a line with no status defaults to 302 (Cloudflare's default); a malformed line (one field) is skipped.
  - `headers.test.ts`: `public/_redirects` contains exactly the lines `/space /fly 301` and `/space/ /fly 301`.
  - `shell.spec.ts`: `request.get('/space?q=agent-security', { maxRedirects: 0 })` → status 301, `location` header `/fly?q=agent-security`; same for `/space/`.
  - `dist.spec.ts` sitemap test: the list becomes `['/', '/work', '/about', '/work-with-me', '/fly', '/work/karigar', '/work/anchor']` and add `expect(xml).not.toContain('/space')`.

- [ ] **Step 2: Run** `npx vitest run tests/unit/serveDist.test.ts tests/unit/headers.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** `parseRedirects` (whitespace-split, `from to [status]`, skip `#` and blanks) and read `_redirects` per request like `_headers`; write `public/_redirects`; in `sitemap.xml.ts` replace `'/space'` with `'/fly'`.

- [ ] **Step 4: Run** the unit tests again. Expected: PASS. (The e2e parts run in Task 6, once `/fly` exists.)

- [ ] **Step 5: Stage** the five files and tests. Note in `docs/testing.md` that the local server now applies `_redirects` too.

---

### Task 4: Prompt bar without `tour` and `share`

**Files:**
- Modify: `src/features/prompt/parse.ts`, `src/features/prompt/run.ts`, `src/features/prompt/mount.ts`
- Test: `tests/unit/prompt.test.ts`

**Interfaces:**
- Produces: `Command` union without `share`/`tour`; `Effect` = `navigate | print | clear`; `HELP_LINES` without the two lines; `resume` with no argument now means `mlsec` (help line reads `resume [genai]    the résumé (ML security by default)`), matching the nav button.

- [ ] **Step 1: Write the failing tests** in `prompt.test.ts`: `parse('tour', ids)` and `parse('share', ids)` → `{ ok: false, error: 'Unknown command "tour". Type help.' }` (and `"share"`); `HELP_LINES.join('\n')` matches neither `/\btour\b/` nor `/\bshare\b/`; `execute({ name: 'resume', version: 'mlsec' })` → `/resume-mlsec.pdf` and `parse('resume', ids)` yields `version: 'mlsec'`. Remove the old tests for `tour`/`share`/default-genai.

- [ ] **Step 2: Run** `npx vitest run tests/unit/prompt.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement**: drop both from `BARE`, the union, `execute` and `HELP_LINES`; default `resume` version `'mlsec'`; remove the `share` branch in `mount.ts`.

- [ ] **Step 4: Run** `npx vitest run tests/unit/prompt.test.ts && npm run check`. Expected: PASS, 0 errors.

- [ ] **Step 5: Stage** the three source files and the test.

---

### Task 5: The home skeleton: acts, credits, actions

**Files:**
- Create: `src/lib/film.ts`, `src/lib/credits.ts`, `src/components/film/Acts.astro`, `src/components/film/Credits.astro`, `src/components/film/Actions.astro`
- Modify: `src/pages/index.astro` (rewritten; drops story, space map, `buildSpace`, `PromptBar` stays)
- Test: `tests/unit/film.test.ts` (new), `tests/e2e/home.spec.ts` (new; replaces the home tests in `site.spec.ts`)

**Interfaces:**
- Produces (`src/lib/film.ts`):

```ts
export type ActKind = 'Build' | 'Agents' | 'Break';
export interface Act { numeral: 'I' | 'II' | 'III'; title: 'Builds' | 'Agents' | 'Security'; kind: ActKind; ids: readonly string[] }
export interface FilmProject { id: string; title: string; line: string; href: string | null }
export interface ResolvedAct extends Act { projects: FilmProject[] }
export const ACTS: readonly Act[];
export const FALLBACK: Readonly<Record<string, { title: string; line: string }>>;
export function resolveActs(written: ReadonlyArray<{ id: string; title: string; oneLiner: string }>): ResolvedAct[];
```

  `ACTS` = I Builds/Build `['deepsight','jal-drishti','project-3']`, II Agents/Agents `['karigar','white-box-composer','gallasaathi']`, III Security/Break `['anchor','crescendo-defence','horizon']` (the film's order). `FALLBACK` holds the prototype's three entries verbatim (`DEEPSIGHT` / "Side-scan sonar review console that flags man-made debris on the seabed.", `Jal Drishti` / "Capture and summary to come.", `Project 3` / "Placeholder."). `resolveActs` takes title/line from `written` when the id is there (`href: '/work/<id>'`), else from `FALLBACK` with `href: null`; it throws if an id is in neither.
- Produces (`src/lib/credits.ts`): `export const CREDITS: { name: string; tagline: string; experience: Entry[]; awards: Entry[]; certifications: Entry[]; education: { degree: string; school: string }; madeWith: string }` with `type Entry = { label: string; title: string; note: string }`; values verbatim from the prototype credits.
- Produces (components): `<Acts acts={ResolvedAct[]} />` renders per act a `section` with `aria-labelledby`, "Act I" mono label, `h2` title, and per project an `article` with kind label, `h3` title, line, and either "Read the write-up" link or the mono note "Write-up coming"; `<Credits />` renders `CREDITS` as headed `dl`s; `<Actions />` renders "Download résumé" (`RESUME.mlsec`, filled), "Work with me" (`/work-with-me`), "Fly it yourself" (`/fly`), "All work" (`/work`).
- `index.astro`: title block (`h1` owner name, the approved headline from `HEADLINE` as one line, mono "AI engineer, ML security"), a 2.39:1 band, `<Acts>`, `<Credits>`, `<Actions>`, `<PromptBar>`. Server-rendered, no film yet (F3 adds stills images and the film on top of this markup).

- [ ] **Step 1: Write the failing tests.**
  - `film.test.ts`: `ACTS.flatMap(a => a.ids)` equals the nine ids in film order; every id with a file in `content/projects/` is not in `FALLBACK`, and every other id is; `resolveActs` with `[{ id: 'anchor', title: 'Anchor', oneLiner: 'x'.repeat(12) }]` plus the rest from fixtures gives `href: '/work/anchor'` for anchor and `href: null` for `deepsight`; `resolveActs([])` throws for `karigar` (no write-up and no fallback); `CREDITS.awards` has 7 entries and the first is `{ label: 'Winner', title: 'INNOVORTEX 4.0, Nonilion Track', note: 'Nov 2026, Karigar' }`.
  - `home.spec.ts`: `/` has `h1` "Har Agam Deep Singh" and the headline; three act headings Builds, Agents, Security in that order; nine project titles; every `a[href^="/work/"]` on `/` returns 200 and none points to `deepsight|jal-drishti|project-3`; the four actions have the hrefs above; the credits list "INNOVORTEX 4.0"; with JavaScript disabled the same content is present; no request for `/data/` or a `three`/`scene` chunk.
  - In `site.spec.ts` delete the home tests that pin the old story ("Build | Break split…", "Break-side figures…", "flagships show their measured figure…" home part, "hero headline… 1280x800", "home lists six flagships…") and the `/` part of "content is complete with JavaScript disabled".

- [ ] **Step 2: Run** `npx vitest run tests/unit/film.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement** `film.ts`, `credits.ts`, the three components (styled with tokens only; mono for labels; tap targets ≥ 44 px) and the new `index.astro` (`resolveActs((await getProjects()).map(p => p.data))`).

- [ ] **Step 4: Run** `npx vitest run tests/unit/film.test.ts && npx playwright test tests/e2e/home.spec.ts tests/e2e/site.spec.ts --project=chromium`. Expected: PASS.

- [ ] **Step 5: Stage** new and changed files. Update `docs/flow.md` (home entry point is now server-rendered acts/credits/actions; story controller gone).

---

### Task 6: Nav, `/fly` placeholder, and the removed UI out of the build

**Files:**
- Create: `src/pages/fly.astro`, `tests/unit/shipped.test.ts`
- Modify: `src/components/Nav.astro`, `src/layouts/Base.astro` (`current` union), `src/components/Footer.astro`, `astro.config.ts`
- Delete: `src/pages/space.astro`, `src/features/story/` (all), `tests/unit/story.test.ts`, `tests/e2e/story.spec.ts`, `tests/e2e/space.spec.ts`, `tests/e2e/lab.spec.ts`, `tests/e2e/yourturn.spec.ts`
- Modify tests: `tests/e2e/xbrowser.spec.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/shell.spec.ts`, `tests/e2e/dist.spec.ts`, `playwright.config.ts` (comment about story autoscroll)

**Interfaces:**
- Consumes: `Acts` and `resolveActs` (Task 5), `parseRedirects` (Task 3).
- Produces: `current?: 'home' | 'work' | 'fly' | 'about' | 'hire'` on `Base` and `Nav`; `/fly` page = `h1` "Fly it yourself", one line "The three worlds of the film, live in your browser. Being built; until then, here they are as stills." (owner may reword), then `<Acts>`; F4 replaces the body.
- Kept but unshipped (spec §5.4): `src/engine/`, `src/state/`, `src/features/space/`, `src/features/flight/`, `src/lib/buildSpace.ts`, `ml/`, `public/data/` (source only) and their unit/pytest tests.

- [ ] **Step 1: Write the failing tests.**
  - `shipped.test.ts`: walks `src/pages`, `src/components`, `src/layouts` and asserts no file imports a path matching `/engine\/|\/state(\/|'|")|features\/(space|story|flight)|lib\/buildSpace/`; asserts `src/pages/space.astro` and `src/features/story` do not exist.
  - `dist.spec.ts`: after build, `dist/data/` does not exist; no file in `dist/` is ≥ 25 MiB; no `dist/_astro/*.js` mentions `WebGLRenderer`.
  - `shell.spec.ts`: nav on `/` has links Work, About, Work with me, Fly and a "Download résumé" link to `/resume-mlsec.pdf`; `aria-current="page"` on Fly when on `/fly`; focusing "Download résumé" by keyboard gives a computed `outline-color` different from its `background-color` and an `outline-width` ≥ 2px; the redirect checks from Task 3.
  - `a11y.spec.ts`: page list becomes `/`, `/work`, `/work/anchor`, `/about`, `/work-with-me`, `/fly`, `/no-such-page`; delete the "interactive states" test; keep the 390 px loop.
  - `xbrowser.spec.ts`: replace the story and sandbox tests with `home renders acts and actions` (`/`, three act headings, résumé link) and keep `directory and form validation`.

- [ ] **Step 2: Run** `npx vitest run tests/unit/shipped.test.ts`. Expected: FAIL (space page and story still there).

- [ ] **Step 3: Implement.** Delete the listed files. Nav per Global Constraints (wordmark left; résumé button right, filled `--accent` with `--on-accent` text and a `--text` focus outline offset 3px; links wrap to a second row under 48rem, each ≥ 44 px). Footer keeps both résumé links. Add to `astro.config.ts` an integration `{ name: 'drop-unshipped-data', hooks: { 'astro:build:done': ({ dir }) => rm(new URL('data/', dir), { recursive: true, force: true }) } }` with a comment pointing to spec §2 non-goals; record it in `docs/decisions.md` (why: `public/` is copied wholesale and the ML artifacts are not used by any page; alternative: moving `public/data/`, rejected because the ML pipeline, parity fixture and unit tests all read it there). Create `fly.astro`. Fix the `reducedMotion` comment in `playwright.config.ts`.

- [ ] **Step 4: Run** `npx vitest run && npm run check && npm run lint && npx playwright test`. Expected: all PASS (Chromium full, Firefox/WebKit `xbrowser`).

- [ ] **Step 5: Stage** everything above (including deletions: `git add -A src tests astro.config.ts playwright.config.ts`). Update `docs/flow.md` (removed routes; kept-not-shipped list) and `docs/testing.md` (spec list).

---

### Task 7: Inner pages in the film's language, responsive at phone widths

**Files:**
- Modify: `src/styles/global.css` (base type, links, focus, `.container`, a shared `.band` page-head motif; Hallmark header rewritten for the new direction), `src/pages/work/index.astro`, `src/pages/work/[id].astro`, `src/pages/about.astro`, `src/pages/work-with-me.astro`, `src/pages/404.astro`, `src/components/PromptBar.astro`, `src/components/Footer.astro`
- Test: `tests/e2e/responsive.spec.ts` (new)

**Interfaces:**
- Produces: `.band` — a page head framed by top and bottom black bars, height ratio 2.39:1 on wide screens, bars thinner (≤ 12 px) under 48rem; used as the head of `/work`, `/work/[id]`, `/about`, `/work-with-me`, `/fly`, `404`. Same routes, same content and same element ids/names (existing e2e for the directory and the form keep passing unchanged).

- [ ] **Step 1: Write the failing test** `responsive.spec.ts`: for each path in `['/', '/work', '/work/anchor', '/about', '/work-with-me', '/fly', '/no-such-page']` and each viewport in `[[360,740],[390,844],[414,896],[768,1024],[740,360],[844,390],[896,414],[1024,768]]`:
  - `document.documentElement.scrollWidth <= innerWidth`;
  - every visible `a, button, input, select, textarea, summary` that is not an inline link inside running text (`a` whose parent is `p`, `li` or `dd` with other text) has a bounding box ≥ 44 × 44 (inputs: height ≥ 44);
  - every visible `main p` has computed `font-size` ≥ 16px.

  Failure messages name the path, viewport and offending element (`outerHTML.slice(0, 120)`).

- [ ] **Step 2: Run** `npx playwright test tests/e2e/responsive.spec.ts --project=chromium`. Expected: FAIL somewhere (old styles).

- [ ] **Step 3: Restyle** each page and component: serif body at `--fs-md` (16 px) and up, mono only for labels/meta, hairlines `--line`, accent only for the one filled action, active states and focus; keep every route, heading text, id and form field name. Run the `hallmark` skill (`audit` mode on the built pages) once the restyle is in place and fix its FAILs.

- [ ] **Step 4: Run** `npx playwright test tests/e2e/responsive.spec.ts tests/e2e/site.spec.ts tests/e2e/hire.spec.ts tests/e2e/a11y.spec.ts --project=chromium`. Expected: PASS.

- [ ] **Step 5: Stage** the pages, components, `global.css` and the new spec.

---

### Task 8: F1 gate run and docs

**Files:**
- Modify: `docs/testing.md` (Lighthouse and sloplint records, responsive spec), `docs/implementation.md` (F1 Status), `docs/STATUS.md`, `docs/idea.md` §7 (design direction now the film; pointer to the spec), `docs/technical.md` (fonts, routes, budgets unchanged)

- [ ] **Step 1: Full gate.** Run `npm run test:all`. Expected: lint, check, unit, e2e (3 browsers), ML all PASS. Any failure is fixed at its root cause before moving on.

- [ ] **Step 2: Sloplint** on every route, as in `docs/testing.md`: `node ~/.claude/skills/hallmark/scripts/sloplint.mjs src/styles/global.css --genre <genre from the new Hallmark header> --url http://localhost:4399/<route>` for `/`, `/work`, `/work/anchor`, `/about`, `/work-with-me`, `/fly`. Expected: 0 FAIL each.

- [ ] **Step 3: Lighthouse** mobile and desktop on `/`, `/work`, `/work/anchor`, `/fly` (command in `docs/testing.md` §Lighthouse). Expected: LCP ≤ 2.5 s, CLS ≤ 0.1, TBT within budget; scores recorded in a new table row per page and preset.

- [ ] **Step 4: Docs.** F1 Status in `implementation.md` → "built; awaiting phase-reviewer" (not "done": the reviewer cannot run while the context-mode hook rewrites Agent prompts in auto mode); `STATUS.md` resume point → F2 next, with the blocked review noted; `idea.md`/`technical.md` updated as listed.

- [ ] **Step 5: Stage** the docs. Tell the owner: F1 is staged, ready for `/quiz` and commit, and the `phase-reviewer` run is waiting on the hook being disabled or auto mode being off.
