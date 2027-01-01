# Testing

**Status:** Phase 1–4 suites in place. Full gate: `npm run test:all` (also in `.claude/test-command`). It runs lint (ESLint + Prettier), then typecheck (`astro check`), then Vitest, then Playwright (which builds the site with a fixed test form key, `e2e-test-key`, so it never depends on `.env`; Web3Forms is always mocked; artefacts go to `test-results/run-<port>/`; and serves `dist/` on a per-run port (`E2E_PORT`) with `scripts/serve-dist.mjs`, applying `public/_headers` and `public/_redirects` like Cloudflare Pages), then pytest.

**Machine load:** the e2e suite has 5 s assertion timeouts and runs workers in parallel. A heavy job on the same machine (seen 2026-12-11: a Blender render at normal priority) starves it, and up to 11 tests time out at about 2 min each, with no code change behind it. Run renders at low priority (`.superpowers/film/render_all.cmd` is launched with `start /LOW`). The gate then passes with a render running alongside (verified 2026-12-11: 373 + 100 + 54).

## Current tests (rows marked "kept, not shipped" guard the dots-era code)

| File | Proves |
|---|---|
| `tests/unit/headers.test.ts` | `public/_headers` caches `/film/*`, `/fly/*`, `/audio/*` for a day (not immutable) and sets a strict CSP: `default-src 'self'`, `script-src` exactly `'self'` (no inline, eval, data:, blob:, wildcard or remote), `connect-src` only self + Web3Forms, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`. It also sets HSTS (≥1 year, includeSubDomains), nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy and COOP same-origin |
| `tests/unit/tokens.test.ts` | Film palette values and WCAG contrast pairs (ink, dim and amber on stage and panel ≥ 4.5:1; text on amber ≥ 4.5:1; control edge ≥ 3:1);  `tokens.css` defines every colour, font and motion token. The reduced-motion block sets every `--dur-*` to `0ms`. No file in `src/` (css, astro, ts/tsx/js/mjs, svg, html) contains a colour or duration literal |
| `tests/unit/tokenGuard.test.ts` | The guard catches: hex, rgb/hsl/oklch/lab/color-mix, named colours, single- and multi-line durations, `<style>` blocks and `style=""` in `.astro`, colours in TS, numeric `setTimeout`/`setInterval`, and SVG fills. It allows var() tokens, comments, URL hashes and content text |
| `tests/unit/prompt.test.ts` | Prompt parser: allowlist, typed args (`open` only known ids, `resume genai|mlsec`), length and control-character limits, injection kept as inert text, every navigate effect is same-origin, `contact` prints no phone number |
| `tests/unit/hire.test.ts` | Form validation (every field and limit, prototype keys ignored) and submit: posts JSON to Web3Forms, "sent" only on `success: true`; service, non-JSON, HTTP 500 and network errors; honeypot and <3 s blocked without a request; no key → no request |
| `tests/unit/directory.test.ts` | Directory filter by side, domain and multi-word search (regex characters are plain text); URL query allowlisted and clamped |
| `tests/unit/content.test.ts` | Every `content/projects/*.md` passes the schema, id = filename, approved (`draft: false`), no TBC/TODO; 6 flagships, 3 per side; links https/mailto only |
| `tests/unit/env.test.ts` | Cloudflare build fails without `PUBLIC_WEB3FORMS_KEY`; local/CI builds do not |
| `tests/e2e/site.spec.ts` | Home: headline, three actions, hero fits 1280×800, six flagships split Build/Break; every case study renders without JS errors or a 3D bundle; both PDFs served; content complete with JS off; Directory filters and URL state; prompt bar (help, injection, open, search); no broken internal links; external links https/mailto; keyboard skip link and form tab order (honeypot unreachable); no phone number in page text |
| `tests/e2e/hire.spec.ts` | Form with Web3Forms mocked via `page.route` (never called for real): field errors and focus, sending → sent with payload, 500 / `success:false` / network failure → error with email fallback, honeypot and <3 s blocked with no request, Web3Forms is the only foreign origin; nothing paints over a field at 1896×1027, 1280×800, 390×844 (pixel check) |
| `tests/e2e/dist.spec.ts` | Built HTML: no inline scripts or `on*=` handlers, excluded projects absent, sitemap complete (`/fly`, no `/space`), title/description/canonical/OG image on every page; no `dist/data/`; every file < 25 MiB (Cloudflare limit); no shipped script contains `WebGLRenderer` (until `/fly`, F4) |
| `ml/tests/test_requirements.py` | Every ML dependency (core, dev, embed) is pinned to an exact version |
| `ml/tests/test_pipeline.py` | L2 normalisation rejects zero/NaN/inf; PCA recovers the dominant axis with a deterministic sign; projection formulas; steering axis, formula and clamping; parent ranking (best child, id tie-break); leave-one-group-out; record ids and determinism; whole pipeline byte-identical across rebuilds (fake encoder) and schema-valid; schema checks catch broken artifacts; committed `public/data` matches its manifest, the pinned model and the current content; evaluation values consistent with axis flags; no phone, email or local path in `public/data` |
| `tests/unit/engine.test.ts` | Phase 4 parity: every preset ranks exactly as `queries.json`; every record projects onto `projection.json` (1e-4) and the fixture (2e-6); 162 steered cases (6 presets × 27 pads, incl. out-of-range) match `tests/fixtures/parity.json`; steering is the identity at centre, clamps, ignores NaN and disabled axes, never degenerates; tie-breaks by id, best child first in data order |
| `tests/unit/artifacts.test.ts` | `parseSpace` accepts the committed data and rejects 24 corruptions (dims, non-unit, NaN, duplicate/misaligned ids, `javascript:`/external routes, unknown parents, axis errors, oversize text). `loadSpace` falls back to `/work` on hash mismatch, 404, invalid JSON, missing hashes, network error, oversize (actual or declared), a tampered manifest with invalid data, and timeout |
| `tests/unit/state.test.ts` | Reducer allowlists every action (unknown ids/values return the same state; free flight only in Your turn; Your turn stops the autopilot; no mutation). URL codec: full decode, defaults encode to an empty URL, 17 invalid inputs fall back, 2-decimal rounding, 5,000 valid states round-trip, 10,000 hostile URLs + 3,000 near-miss numbers always decode valid and are a fixed point |
| `tests/unit/engineBoundary.test.ts` | No file in `src/engine` or `src/state` imports React or Three, and relative imports stay inside them; the ESLint rule fires on a probe there and not in `src/scene` |
| `tests/unit/space.test.ts` | Sandbox derivations equal the engine (every preset × 3 pads: ranking, base ranking, query point); Why-this numbers (rank, base rank, steering delta, best child, 5 neighbours from other projects, variance); regions cover every record; equation text; store notifies only on change |
| `tests/unit/lab.test.ts` | Lab engine equals `evaluation.json` lab references exactly (per query × state and aggregates); clean = semantic ranking; poisoned adds every fixture once; defended keeps verified only; no judgments → null; index bytes unchanged after every action; works deep-frozen; `lab-fixtures` validation rejects 9 corruptions |
| `ml/tests/test_lab.py` | Lab ranking per state, relevant set, metric definitions, retention N/A, no input mutation; committed fixtures equal the approved YAML; reference recomputes from committed vectors; fixtures carry no exploit payloads or links |
| `tests/unit/story.test.ts` | (kept, not shipped: the story maths the kept 3D map imports) Leg at a scroll position (1 px arrival tolerance), local progress, each leg lasts its weight whatever its height, monotonic spline parameter, 92 s total; autopilot machine: input holds, 4 s idle resumes, more input restarts the timer, Pause survives input and idle, end is final, bad ticks ignored |
| `tests/unit/film.test.ts` | The nine film projects in film order across three acts (I Builds/Build, II Agents/Agents, III Security/Break); a fallback brief exactly for projects without `content/projects/<id>.md`; written projects link to `/work/<id>`, the rest have no link; no brief is invented (throws); credits: seven awards, first INNOVORTEX 4.0; no phone or email |
| `tests/unit/fonts.test.ts` | Domitian roman/italic/bold WOFF2 present and < 60 KB; OFL licence beside them; three `@font-face` rules with `font-display: swap`; Instrument Sans gone from CSS and `package.json` |
| `tests/unit/shipped.test.ts` | No page, layout or component imports the retired dots code (engine, state, space, story, flight, buildSpace); `/space` page and the story mount are gone; `/fly` exists |
| `tests/unit/filmData.test.ts` | `src/data/film.json`: three acts whose beats are the nine projects in film order; holds inside their act; every referenced video, tracks file, poster, opener and still (1280 and 640) exists; each act MP4 ≤ 4.5 MiB and every `public/film` file < 25 MiB; tracks only for the nine, 9 values per quad row and 5 per box row |
| `film/tests/test_page_data.py` (pytest) | Band remap (rows 92..627 → 0..1, off-band stays off-band), act-local times `(f-1)/24`, beats in film order, 3-decimal tracks, `--check` works from `meta.json` alone and fails on any changed value, committed outputs are current |
| `film/tests/test_encode.py` (pytest) | ffmpeg arguments (band crop, grade, yuv420p, CRF, GOP 12, faststart, no audio), per-act CRF, still at the middle of the focus hold, opener at 4 s, atomic writes (no partial file on failure) |
| `tests/unit/filmCore.test.ts` | Film clock (act starts, crossfade mix), scroll table (monotonic, round trip, hold costs 3.2 units), track sampler (interpolation, gaps, edges), beats (active window, snap only inside a hold, push-in ramp), smoothing (frame-rate-independent easing, whole-frame seeks, same-frame test), layout (frame and push geometry; card clear of all nine screens at 1024×640 … 3440×1440) |
| `tests/unit/journeyPhotos.test.ts` | Credits photos: twelve listed and present, each described, each < 250 KB, no EXIF/XMP/GPS bytes |
| `tests/e2e/film.spec.ts` | Film (Chromium, motion on, 1440×810): Sound switch off by default with no `/audio/` request until pressed, then Act I's loop; follows the act (Act III loop at HORIZON), hushed while a write-up is open, off again; a remembered "on" waits for the first touch and a press turns it off; radio card names the track and SonicScript on sound-on and act change; no layout shift when the film turns on (1350×940, CLS < 0.02); Acts II–III wait for the first scroll; poster first then Act I plays from a `blob:`; all nine chapters land on their hold with the outline only on that screen and the card clear of it; outline still and unblinking in holds; blurred scene around a pushed frame; ultrawide resize keeps the card clear; drawer for unwritten and written projects, built in, focus return and scroll kept on Esc; screen hotspot is a link; Skip the film → credits; after the film the picture fades (credits on black); missing Act I → stills, no errors; no outline without tracks; reduced motion and phones get stills with no video |
| `tests/unit/chapters.test.ts` | Phone chapters: 13 stops in film order (act openings, nine holds, end); forward legs inside an act, across one and two acts; backward is a cut |
| `tests/e2e/phone.spec.ts` | Phone film (Pixel 7 and iPhone 13 emulation, motion on): 4:3 picture with the card below; Next plays then holds; Next while playing retargets, Previous cuts back; chapter list cuts to a project; write-up full width, Esc returns focus; swipe left steps on; landscape 844×390 keeps the picture within 72% of the height, no overflow; act 404 → stills, no errors; reduced motion → no video; Sound button off until tapped, then Act I's loop and the radio card |
| `tests/e2e/band.spec.ts` | The inner-page head band is one colour edge to edge on /work, a write-up, /about, /fly and 404 at 1920, 1280 and 390 wide |
| `tests/unit/directory.test.ts` | /work's extra projects: every featured and supporting project from content.md, unique ids not clashing with write-ups, valid side/domain, short line, GitHub on the owner's account, no excluded repo |
| `tests/unit/film.test.ts` (credits) | Wins name their project (Smartohack → Jal Drishti, Corporate Glitch → Anchor, …), no ₹/cash/prize in the awards; "Made with" is four lines with no commas |
| `film/tests/test_patch_screens.py` | Screen patch: quad corners map to TL, TR, BR, BL pixels; back-facing or off-frame quads are skipped; the paste changes only pixels inside the quad. `test_encode.py`: `--src` reads another frames root |
| Sound question + preload (2026-12-14) | `film.spec.ts` "the sound question": first visit asks, all three acts requested meanwhile, no audio fetched, progress reaches "The film is ready"; Play with sound starts the score and is remembered; Watch without sound stays silent and is not asked again; Esc = without; reduced motion never asked. "the Music switch is a clear, big control" (≥ 44 px tall, ≥ 110 px wide, ≥ 15 px text, border, icon, `aria-pressed`). `phone.spec.ts`: View in 3D asks and downloads all three phone acts; all three play from `blob:`; first paint check now measured in the page (resource start vs `loadEventStart`). `tests/unit/preload.test.ts`: byte progress and whole-file download. All tests start with the question answered "off" (`playwright.config.ts` `storageState`) |
| `phone.spec.ts` "Next again while playing" (2026-12-14) | The second Next now waits for `data-playing=1`: tapping twice instantly raced the loading guard (a tap while loading is ignored on purpose), so it failed whenever Act I was still loading |
| `tests/e2e/site.spec.ts` (facts vs Next) | On every write-up, scrolled to the bottom at 1920×1035 and 1280×720, the facts column ends above the "Next" link |
| Vitest timeouts | `vitest.config.ts` sets `testTimeout: 30_000` (2026-12-13), and the two real-ESLint cases in `engineBoundary.test.ts` 60 s: the 10,000-URL fuzz and typed ESLint runs take ~5 s idle and timed out at the 5 s default while Blender rendered. Timeouts only catch hangs |
| `tests/e2e/mobile-checklist.spec.ts` | Owner's mobile checklist (Pixel 7): every write-up fits 360 px (tables too); résumé and Work reachable without the film; a vertical swipe never changes the scene; rotation and address-bar resizing keep the controls on screen; returning from a write-up keeps the scene; throttled (CPU ×4, 1.6 Mbps, 150 ms) the first tap answers within 0.5 s and the film arrives. `responsive.spec.ts` now includes 430×932 |
| `tests/e2e/film.spec.ts` (smoothness) | The ambient glow has no CSS filter and a ≤ 48 px canvas; acts II and III become in-memory blobs without a scroll; the same scripted scroll with the glow shown vs hidden differs by < 5 points of frames over 25 ms (robust to machine load; 19.7 points with the old blur). The old "acts II/III only after a scroll" test is retired (owner asked for everything preloaded) |
| `tests/e2e/phone.spec.ts` (3D mode) | Phone home keeps the stills with View in 3D under the title, no overflow at 360/390/430; the mode covers the viewport with controls at the bottom and the page locked; Close and Back restore the place; controls have `touch-action: manipulation` and ≥ 44 px; a second tap while an act loads is not a second step; closing hushes the music; Roll the credits closes 3D mode and puts the name at the top of the screen, focused, stills out of view; landscape keeps picture and controls on screen |
| `tests/unit/tiers.test.ts` | /work levels: three titles in order, Flagship and Research members in order (Anchor first), every project in exactly one level. `site.spec.ts`: the groups render in that order and a level with no match hides |
| `tests/unit/renderConfig.test.ts` | Render: `_headers` and `_redirects` parse rule by rule; `render.yaml` is a static site from `dist` with the form key as a secret, and is committed exactly as generated (`node scripts/render-yaml.ts`) |
| `tests/unit/wrangler.test.ts` | Deploy config: `wrangler.jsonc` serves `./dist` as static assets with no Worker script, unknown paths get the 404 page |
| `tests/unit/sound.test.ts` | Score engine (`createScore`, fake Web Audio): no context and no fetch until on; starts on `opening`; only the current scene is loaded and looped; a change starts the new cue 0.18 s late under a one-shot sweep and fades the old; the latest scene wins; same scene is a no-op; hush and hidden tab ramp the master and suspend; off fades and stops fetching; only the five scenes are requested; a failed file is silent and retried; `preload` fetches every cue once, only after opt-in |
| `tests/unit/flyControls.test.ts` | `/fly` flight maths: look, speed-limited flight with and without inertia, world box and water, long-frame cap, pose → angles, glide (short way round, lens) |
| `tests/unit/flyWorld.test.ts` | `/fly` screen quads: lifted off the bezel along the face normal; image upright |
| `tests/e2e/fly.spec.ts` | `/fly` (Chromium, SwiftShader WebGL; its tests run one at a time in one worker, since seven software-WebGL pages at once starved the other workers and home.spec timed out). Also: a world left behind no longer answers the pointer; Pixel 7 touch (page clock driven, since software WebGL fails the phone probe): the stick flies, a tap on a screen opens it; a CPU-throttled phone gets the stills and the note; picker with sizes; a world loads, Next project, write-up, Esc focus; N + Enter opens the screen in view; pointer marks the hovered screen; Back to the worlds; no WebGL 2 → stills and a note; a world that fails to load says so |
| `film/tests/test_uvbox.py` | Act III export: box UVs on the axes across each face at the film's scale; window UVs on the film's grid, roofs and end walls dark; window texture dark on the street floor and between windows, about 40% lit, repeatable per seed |
| `film/tests/test_fly_assets.py` | Screen rectification maths; every packaged world complete and < 12 MiB |
| `tests/e2e/home.spec.ts` | Home: name and headline; acts and nine projects in film order; six write-up links all 200, unwritten projects unlinked ("Write-up coming"); four actions and their hrefs (résumé → `/resume-mlsec.pdf`); credits from the résumé; complete without JS; no `/data/` or 3D requests |
| `ml/tests/test_story.py` | 13 legs in storyboard order; leg start times (poison 60 s, defend 68 s, close 78 s, Your turn 92 s); flagship captions equal the case-study front matter; no unpublished Crescendo number; waypoints equal real coordinates or projected query points |
| `tests/unit/flight.test.ts` | Flight keys (WASD, Q/E, Shift); never from inputs, textareas, selects, sliders or contenteditable; Escape always exits; integrator: forward along the view, ~250 ms in / ~600 ms out, boost, up/down, bounded, no NaN, pitch clamp, camera start |
| `ml/tests/test_parity.py` | `tests/fixtures/parity.json` equals a fresh build from `public/data`, covers every preset × pad, and its centre-pad rankings equal `queries.json` |
| `tests/e2e/shell.spec.ts` | Pages are served with the `_headers` CSP and run without CSP violations (prompt bar used); unknown paths return the 404 page with status 404. The built site renders the name and headline, makes no request to another origin (compared exactly, not by prefix), logs no console errors, and its background is the stage token; body text is in Domitian; `/space` and `/space/` answer 301 to `/fly` keeping the query; the nav has Work, About, Work with me, Fly (current page marked) and the Download résumé button (→ `/resume-mlsec.pdf`), whose keyboard focus ring differs from its amber fill |

**Partly covered locally:** `scripts/serve-dist.mjs` applies `public/_headers`, so the e2e suite runs every page under the real CSP and fails on any CSP violation (`tests/e2e/shell.spec.ts`). What Cloudflare itself serves still needs one live check. After Pages is connected, run `curl -sI https://haragam.dev/` and check:
- CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy and COOP are all present;
- `http://` redirects to `https://`.

Setup on a new machine: `npm ci`, `npx playwright install chromium firefox webkit`, `python -m pip install -r ml/requirements-dev.txt`.

## Design checks (Phase 2)

- `hallmark` sloplint with render, against `npx astro preview --port 4399`: `node ~/.claude/skills/hallmark/scripts/sloplint.mjs src/styles/global.css --genre modern-minimal --url http://localhost:4399/<route>` (puppeteer-core via `HALLMARK_PUPPETEER`, system Chrome). 2026-12-10: 0 FAIL on /, /work, /work/crescendo-defence, /about, /work-with-me. Screenshots land in `.hallmark/shots/` (git-ignored).
- `impeccable` critique and audit on the same routes (results summarised in `STATUS.md`).
- OG image: `npm run build && node scripts/og.mjs` regenerates `public/og.png`.

## ML pipeline checks (Phase 3)

- ML tests run with `ml/.venv` when it exists, else the system `python` (CI): `npm run test:ml` → `scripts/run-ml-tests.mjs`.
- **Real-model reproducibility** (needs the venv and the model): `ml/.venv/Scripts/python ml/build_index.py --check` must print `identical`. 2026-12-10: identical.
- **Measured (2026-12-10, 39 records):** explained variance 2D 0.226, 3D 0.303; top-5 neighbour overlap 2D 0.497, 3D 0.651; security axis 6/6 leave-one-project-out (thinnest margin: GallaSaathi at −0.002, so the result is fragile); research axis 4/4 held-out phrases (two held-out negatives paraphrase the owner's own products, so this is an easy test); both `experimental` (n < 10). Print with `ml/evaluate_projection.py` and `ml/evaluate_steering.py`.
- **Manual privacy review of `public/data` (2026-12-10):** records are the six approved case studies only (6 project + 33 section records; headings Problem, What I built, My role, Key decisions, Results, Limitations). No email, URL, phone, client-app, slrai, report-generator or gait-paper text. Repeat after every rebuild that adds content.

## User simulation (F5, film site)

`npm run build && node sim/run_sim.mjs --users 1000 --concurrency 8` (seed 2026; `--users 40` for a quick check; ~1 h for 1,000 on the owner laptop). Personas and checks: `sim/users.md`. Results: `docs/user-sim-report.md`.

## Phone film record (F3b)

2026-12-12: phone acts (640×480, centre 4:3, GOP 48) 1.84 / 2.68 / 2.75 MB. Playback probe, Pixel 7 emulation in headless Chromium, Act I opening → DEEPSIGHT hold: 558 frames, median 16.7 ms, max 16.8 ms, 0 over 50 ms. Owner real-device check pending.

## Budget record (F5, release)

2026-12-13, local `dist/` via `scripts/serve-dist.mjs 4399`, `npx lighthouse@12.8.2` with Playwright Chromium (`CHROME_PATH`), headless. Mobile = Lighthouse default (Moto G, slow 4G, 4x CPU), so `/` on mobile gets the phone player.

| Page | Preset | Perf | A11y | BP | LCP | CLS | TBT | Bytes |
|---|---|---|---|---|---|---|---|---|
| `/` | desktop | 99 | 100 | 100 | 0.9 s | 0 | 0 ms | 7.0 MB (Act I) |
| `/` | mobile, two runs | 98, 98 | 100 | 100 | 2.1 s, 2.2 s | 0 | 0 ms | 2.3 MB |
| `/work` | desktop / mobile | 100 / 100 | 100 | 100 | 0.3 s / 1.4 s | 0 | 0 ms | 67 KB |
| `/fly` | desktop / mobile | 99 / 100 | 100 | 100 | 0.4 s / 1.7 s | 0.069 / 0 | 60 / 0 ms | 280 KB (no world picked) |
| `/work-with-me` | desktop / mobile | 100 / 100 | 100 | 100 | 0.4 s / 1.4 s | 0 | 0 ms | 70 KB |

Mobile `/` first measured 95 with an LCP of 2.9 s (over budget): the phone player fetched Act I's 1.8 MB video and the Act II–III posters while the poster (the LCP element) was still loading. Fixed (Act I video after `load`, other posters on demand; `phone.spec.ts` "first paint is not slowed by film files").

**Initial JS (gzip, the module graph from each page's scripts):** `/` 8.5 KB, `/fly` 4.2 KB (three.js loads only when a world is picked), `/work-with-me` 2.2 KB, `/work` 0.8 KB. Budget 200 KB.

## Budget record (F3, film home)

2026-12-12, Lighthouse 12.8.2 on `/` (local `serve-dist`): desktop perf 100, LCP 0.8 s, TBT 0 ms, CLS 0, 7.0 MB at load (Act I only); mobile perf 98, LCP 2.4 s, TBT 0, CLS 0, 400 KB (stills version). Accessibility and best practices 100. sloplint on `/`: 0 FAIL, 0 WARN. Slow wheel scroll (headless Chromium): every frame 16.7 ms, no long tasks. Cross-browser film smoke (`xbrowser.spec.ts`) passes in Chromium, Firefox and WebKit (WebKit plays the streamed file: Playwright's Windows WebKit cannot play `blob:` video). Owner check 2026-12-12: "looks smooth now".

## Film files (F2)

2026-12-12, `python film/encode.py` (CRF 26 / 31 / 29, GOP 2 after the owner's two smoothness checks, 1280×536):

| File | Bytes |
|---|---|
| `public/film/act1.mp4` | 6,603,105 |
| `public/film/act2.mp4` | 8,648,361 |
| `public/film/act3.mp4` | 7,344,557 |
| posters, openers, stills (WebP, 30 files) | ≈ 0.69 MB |
| `public/film/tracks-act{1,2,3}.json` | 139,766 / 127,535 / 102,064 |
| **Total `public/film/`** | **≈ 23.6 MB** |

Reproduce: `python film/page_data.py --check` must print `identical`; after a camera change, re-export `meta` in Blender (`film/README.md`).

## Budget record (F1, film site shell)

2026-12-12, local `dist/` via `scripts/serve-dist.mjs`, `npx lighthouse@12.8.2` with Playwright Chromium 1255, headless. Mobile = Lighthouse default (Moto G, slow 4G, 4× CPU).

| Page | Preset | Perf | A11y | BP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | desktop | 100 | 100 | 100 | 0.4 s | 0 | 0 ms |
| `/` | mobile, two runs | 100, 100 | 100 | 100 | 1.4 s, 1.4 s | 0 | 0 ms |
| `/work` | desktop | 100 | 100 | 100 | 0.3 s | 0 | 0 ms |
| `/work` | mobile | 100 | 100 | 100 | 1.4 s | 0 | 0 ms |
| `/work/anchor` | desktop | 100 | 100 | 100 | 0.3 s | 0 | 0 ms |
| `/work/anchor` | mobile | 99 | 100 | 100 | 1.2 s | 0 | 110 ms |
| `/fly` (placeholder) | desktop | 100 | 100 | 100 | 0.3 s | 0 | 0 ms |
| `/fly` (placeholder) | mobile | 100 | 100 | 100 | 1.2 s | 0 | 0 ms |

**Hallmark sloplint (F1):** `HALLMARK_PUPPETEER=<an npx cache puppeteer-core> node ~/.claude/skills/hallmark/scripts/sloplint.mjs src/styles/global.css --genre atmospheric --url http://localhost:4399/<route>` with `node scripts/serve-dist.mjs 4399` running. 2026-12-12: 0 FAIL, 0 REFLEX on `/`, `/work`, `/work/anchor`, `/about`, `/work-with-me`, `/fly`, `/404` (waivers 44c, 64, 77, 79 and their reasons are in the stamp of `global.css`). Use `/404`, not an unknown path: the linter refuses to render an HTTP 404.

**Phone widths (F1):** `tests/e2e/responsive.spec.ts` checks every page at 360×740, 390×844, 414×896, 768×1024 and the four landscape counterparts: no horizontal scroll, tap targets ≥ 44 px (inline links in running text exempt, WCAG 2.5.8), body text ≥ 16 px (labels and data exempt).

## Budget record (Phase 9, dots site, superseded)

2026-12-11, local `dist/` via `scripts/serve-dist.mjs`, `npx lighthouse@12.8.2` with Playwright Chromium 1255, headless.

| Page | Preset | Perf | A11y | BP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | desktop | 100 | 100 | 100 | 0.5 s | 0.002 | 0 ms |
| `/` | mobile (Moto G, slow 4G, 4× CPU), two runs | 100, 98 | 100 | — | 1.5 s, 2.0 s | 0 | 0 ms |
| `/space` | desktop | 99 | 100 | 100 | 0.5 s | 0.075 | 20 ms |
| `/space` | mobile, two runs | 99, 100 | 100 | — | 2.0 s, 1.5 s | 0.015 | 0 ms |

Mobile LCP varied (1.8–3.6 s) until the boot modules waited for fonts and two painted frames; the rows above are after that change.

- **Initial JS (gzip, static imports, dots site):** `/` 17.3 KB, `/space` 12.6 KB, `/work` 0.8 KB, `/work-with-me` 2.3 KB (budget 200 KB). The scene chunk (three + R3F, 242 KB) loads after first paint and never on phones.
- **INP:** worst interaction on `/space` (15 slider steps, preset changes, lab switch, drawer) 40 ms (budget 200 ms), Chrome with GPU.
- **Frames:** see "Frame-time record" (sandbox and the whole 92 s autopilot; no frame over 50 ms).
- **Cross-browser:** Chromium, Firefox and WebKit pass `xbrowser.spec.ts`. WebKit runs against a second local server without `upgrade-insecure-requests` (WebKit upgrades even `http://localhost`).

## Security lab record (Phase 6)

`ml/.venv/Scripts/python ml/evaluate_security.py` prints the offline reference (2026-12-11, 3 lab queries, k = 5, pad centred): contamination hit rate 0 / 1.00 / 0 (clean / poisoned / defended); contaminated share 0 / 0.33 / 0; recall 1.00 / 0.89 / 0.78; clean utility retention 0.78; false rejection rate 0.025 (`lab/probe-writeup`).

## Frame-time record (Phase 5 gate)

`npm run build && node scripts/fps.mjs` (Chrome with the GPU, 1440×900; flies to all six projects, orbits, steers 40 steps).

| Date | Machine / GPU | Mode | Frames | p50 | p99 | Max | > 20 ms | > 50 ms |
|---|---|---|---|---|---|---|---|---|
| 2026-12-11 | Owner's laptop, Intel Arc (ANGLE D3D11) | headless Chrome | 1084 | 6.9 ms | 7.1 ms | 7.1 ms | 0 | 0 |

| 2026-12-11 | same | headless Chrome, `--story` (whole 92 s autopilot on `/`) | 13,360 | 6.9 ms | 7.1 ms | 48.6 ms | 1 | 0 |

Repeat with `--headed` on the reference laptop before R2 and add a row.

## Lighthouse record (Phase 2 gate)

| Date | Build | Tool | Page and condition | LCP | CLS | Scores (perf / a11y / best practices) |
|---|---|---|---|---|---|---|
| 2026-12-10 | local `dist/` | `npx lighthouse@12`, Playwright Chromium, headless | `/` desktop preset | 0.4 s | 0.004 | 100 / 100 / 100 |
| 2026-12-10 | local `dist/` | same | `/` mobile (Moto G emulation, simulated slow 4G, 4× CPU) | 1.5 s | 0 | 100 / 100 / 100 |
| 2026-12-10 | local `dist/` | same | `/work`, `/about`, `/work-with-me`, `/work/karigar`, mobile | 1.4–1.5 s | 0 | 100 / 100 / 100 |
| 2026-12-10 | local `dist/` after CSS inlining and the review fixes | same, served by `scripts/serve-dist.mjs` | `/` desktop | 0.4 s | 0.004 | 100 / 100 / 100 |
| 2026-12-10 | same | same | `/` mobile | 1.5 s | 0 | 99 / 100 / 100 |

Command: `CHROME_PATH=<playwright chromium> npx lighthouse@12 http://localhost:<port>/ [--preset=desktop] --chrome-flags=--headless=new`. Repeat on the live URL after Cloudflare Pages is connected and add a row.

## Manual checks (each release)

- Watch the home film once on desktop by scrolling through it, and once on a phone with the chapter player, without anything else open.
- Send one real Work with me enquiry and confirm it arrives by email.
- Keyboard-only: reach Download résumé, Work with me, Fly and a write-up from the home; every focus ring visible (amber, ink on the amber button).
- OS reduced motion on: the home shows the stills, no video plays, everything is still reachable.
- `/fly` without WebGL 2 (browser flag): the stills and the note appear.
- Lighthouse on `/`, `/work` and `/fly`; record device, network and scores here.
- Sound question (first visit, private window): the card asks before the film, the % climbs to "The film is ready", Play with sound starts music at once; reload: no card.
- Phone (owner's checklist, real device): on a mid-range Android on mobile data, open View in 3D, step through with Next, rotate the phone, open a write-up and come back, press Back to leave.
- Music: press Music, scroll from the title through the credits with headphones: opening, each act and the closing cue fade in with the sweep, no click at the loop points, quiet under a write-up, silent when the tab is hidden; Mute stops it; the radio card names each cue.

## Phase verification

Every phase: test gate green → `phase-reviewer` confirms the gate → `security-breaker` where the phase is marked 🔒.

## Your manual checks

1. **Real enquiry (Phase 2).** `npm run build && node scripts/serve-dist.mjs 4322`, open http://localhost:4322/work-with-me, send one enquiry, confirm it arrives by email.
2. **Type sign-off (F1).** Run `npm run build && node scripts/serve-dist.mjs 4399` and open http://localhost:4399/ , `/work`, `/work/anchor`, `/about`, `/work-with-me`, `/fly`. Say whether the serif (Domitian) and the mono labels read like the film, and what to change. The film itself is checked in F3.
3. **Real devices (F3b/F5).** On an Android phone (Chrome) and an iPhone (Safari), open the live site: every page fits without sideways scrolling, buttons are easy to tap, the phone film plays chapter by chapter (F3b) and `/fly`'s touch controls work or show the stills (F4). Then turn on VoiceOver or TalkBack and check the home and a write-up read in order.
4. **Live headers (Phase 1).** After Cloudflare Pages is connected: `curl -sI https://haragam.dev/` shows CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP; `http://` redirects to `https://`.

## /fly frame record (F4)

2026-12-12, owner laptop (Intel Arc iGPU, ANGLE D3D11, 144 Hz), headed Chromium, 1280×800, Next ×3 then 2 s of flight: Acts I, II, III median 6.9 ms, max 7.1 ms, 0 frames over 50 ms. Pixel 7 emulation (touch), Act III: max 20.8 ms, 0 over 50 ms. Probe script pattern: load a world, count `requestAnimationFrame` gaps (don't pass `--disable-frame-rate-limit`: it unlocks vsync and the numbers mean nothing).
## Recruitment refinement

Run the usual full gate. The refinement browser spec covers consent bypass with stalled media, recruitment, evidence and native Web Audio sources. The shell spec verifies each PDF's MIME type and signature. To repeat the 1,000-session recruitment simulation, build, run `node scripts/serve-dist.mjs 4349` and run `node sim/refinement.mjs` in a second terminal. No messages or forms are sent. Screenshots are stored in `output/playwright/` using matching before/after names.

Manual check: compare the three musical act changes and reverse travel on speakers or headphones. Check keyboard and touch paths with VoiceOver or TalkBack on physical hardware. Automated runs use real browser engines with emulated viewports.
## December refinement verification notes

The baseline at commit `8467181` passed 550 unit tests. The first two recruitment acceptance tests failed before the changes. The original first-visit dialog offered only a sound choice and the external Anchor result appeared below its internal table. A live browser trace found 25 fading frames in which the old Karigar card remained interactive. Repeating the trace after the change found zero.

All six production FLACs matched the repository files byte for byte. FFmpeg decoded each to the same signed 16-bit PCM as its supplied V3 WAV. The package's own mock tests passed. The portfolio's Playwright tests additionally exercise native Web Audio sources, chapter changes in both directions, source retirement, stalled media and route departure.

Chromium recorded zero horizontal overflow at 1920×1080, 1440×900, 1366×768, 768×1024, 390×844 and 360×800. In single fresh desktop visits, the production reference recorded LCP 3,924 ms and CLS 0.00043. The local build recorded LCP 308 ms and CLS 0. Both visits made zero audio requests after choosing silence. Localhost and Render have different network conditions, so these measurements cannot establish a speedup.

For a timing-sensitive gate on shared hardware, set `AVYAKT_TEST_WORKERS=1`. One three-worker diagnostic exceeded the ambient frame-time threshold. The slow-phone fallback test now limits delivered animation frames because CPU throttling alone does not guarantee slow frames. Visual evidence includes matching local captures of the hero, mobile landing, gate, project holds, Work, Anchor results, Fly picker and hiring page, plus production/local fallback and terminal views.
Final browser configuration runs the frame-timing assertion first, on its own, and then runs up to three workers. The desktop Fly interaction suite uses an 800×500 software-rendering viewport. Its keyboard, pointer, project and drawer assertions are unchanged. Full-size layout checks and the emulated phone Fly tests retain their original sizes.

The score-credit follow-up has three browser checks: the desktop radio card, the phone sound switch, and the Special thanks sentence. Run them with `npx playwright test --project=chromium --no-deps -g "a radio card names|the phone player has the same Sound switch|the credits thank the team"`.

## Project evidence

- **SonicScript:** `python scripts/sonic_evidence.py` (usage in its docstring) compiles the public `astroworld.sonic` with SonicScript's own compiler into a WAV and a Mix Report. The shipped copies are `public/evidence/sonicscript.{webp,mp3}`.
- **Karigar:** one offline order through the public repository in Blender 5.3, two variants, no LLM key: "purani 22K chain 6.2g se 22K ruby lotus pendant banao". Solver log: 1.58, 42.47, 5.31, 6.16, 6.25 g against 6.26 g. Finished estimate 6.07 g ± 0.24 g. `public/evidence/karigar.webp` is the first variant's `render_hero.png`, cropped. The gold rate was an example value.
- **Anchor:** counts copied from `mvp/offline/out/metrics.json` in the public repository.
- **README images** (`docs/avyakt/`): local build, Chromium, 1440×810. The piano roll is drawn from `source/act3.mid` in the V3 zip.

## Professional refinement checks (2026-12-26)

Specs: `recruitment`, `evidence`, `about-evidence`, `making-of`, the chapter-jump case in `film.spec`, `siteUrl.test`. Forms are always mocked.

Load, median of three fresh visits, headless Chromium 1440×900 on localhost (compare only with each other):

| Page | LCP before / after | Transfer before / after |
| --- | --- | --- |
| `/` | 232 / 240 ms | 22,587 / 22,596 KB |
| `/work` | 208 / 264 ms | 88 / 178 KB |
| `/about` | 208 / 208 ms | 63 / 73 KB |
| `/work/anchor` | 220 / 240 ms | 62 / 69 KB |
| `/work-with-me` | 196 / 208 ms | 72 / 77 KB |
| `/fly` | 240 / 244 ms | 300 / 307 KB |

CLS was 0 everywhere except `/fly` (0.10 before and after). Content pages load no film or 3D files. INP needs real visitors and was not measured.

By hand, still open: the score on headphones, a real phone, a screen reader, and the Medium and LinkedIn links (they refuse automated requests).

**Vercel:** `renderConfig.test.ts` pins `vercel.json`; `siteUrl.test.ts` and `env.test.ts` cover the address and the form-key check. After a deploy, run the checks in `docs/deploy-vercel.md`.

**Trailer:** `trailer/tests/` (in `npm run test:ml` and CI) checks the edit list: length, music changes on picture cuts and bar lines, source frames exist, HORIZON never shown, titles inside the running time. `python trailer/scripts/check.py` measures the finished files: streams, length, loudness, true peak, black frames, level around each music change. By hand: watch both cuts with sound on headphones and once on a phone.

## Discoverability

Run npm run test:all. tests/unit/discovery.test.ts checks escaping, attribution, canonical event identity and deduplication. tests/e2e/discovery.spec.ts traverses the sitemap without scripts, checks linked resources and verifies résumé widths, focus and download. dist.spec.ts tests canonical host, CSP data exception and lazy 3D. Run node sim/run_sim.mjs --users 1000 --concurrency 8 after build. Check data saver in Chrome with Save-Data enabled and confirm stills. Use analytics.md for live validation and seo.md for publication checks. Compare screenshots at 390 and 1440 with identical motion and storage settings.

2027-01-01 isolated retry command: node_modules/.bin/playwright.cmd test tests/e2e/fly.spec.ts:18 --project=chromium --workers=1. The frame timing prerequisite passed. The test and teardown timed out. Review Chromium GPU stall messages in isolated.log. sim/refinement.mjs passed 1,000 sessions, p95 2,468 ms.

## Release verification · 2027-01-01

Run on a quiet machine. Use PowerShell `$env:AVYAKT_TEST_WORKERS='1'` then `npm.cmd run test:all`. The original fly.spec.ts:18 test retains its viewport, 120s timeout, keyboard, dialog, console and focus assertions. The full gate builds with test variables. Afterwards run `npm.cmd run build` without those variables. Serve with `node scripts/serve-dist.mjs 4349` and in a second shell run these checks separately, in order.

1. `node scripts/audit-discovery.mjs` compares index.html files to XML, checks public resource types, canonical graph, internal reachability, RSS and résumé with page JS disabled. Inspect both generated docs and compare to the intended claims. External hosts are not fetched.
2. `node scripts/check-fly-idle.mjs` instruments native WebGL2 submissions before navigation. A real first draw, a stationary interval, a project move, open drawer and viewport resize are mandatory. The counter observes real calls. It does not stub rendering. Use the same server and no competing graphics workloads.
3. `node sim/refinement.mjs` runs 1,000 recruitment journeys with fresh storage, checking PDF signatures, work, contact, mobile overflow and unexpected audio or JS errors. Do not rebuild dist during the run.
4. For attribution see tests/unit/discovery.test.ts for referral host boundaries and tests/e2e/discovery.spec.ts for the intercepted SDK queue. Verify live ingestion only after authorized deployment.

The throttled Android check in mobile-checklist.spec.ts now measures the original 500 ms feedback budget from touchstart using the browser clock. It fails if the player is already active, if neither loading nor playing becomes true by the deadline, or if DEEPSIGHT fails to arrive. The real tap, network conditions, 4× CPU throttling and playback assertion remain in place.
