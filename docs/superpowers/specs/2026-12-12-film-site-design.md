# Film site: design

**Date:** 2026-12-12 · **Status:** approved by the owner 2026-12-12 · **Replaces:** the dots-based home (Phase 7 autopilot), `/space` (Phase 5) and the lab UI (Phase 6) as shipped features.

## 1. Intent

The owner rejected 3D-as-background ("gimmicky") and approved, after two cuts, a cinematic first-person film through three art-directed worlds that carry the work: Act I Builds (shallows at dusk), Act II Agents (lunar outpost), Act III Security (night-city heist), ending on a rooftop dawn with end credits drawn from the résumé. Owner, 2026-12-12: "this flow is finalized"; "no dots ... we only need this theme in the full website"; "Fly it yourself" is the same three worlds, live, steered by the visitor (approach 1 below).

Goal for this work: **publishable except placeholders.** Placeholders the owner fills later: the 9 screen captures, write-ups for DEEPSIGHT, Jal Drishti and "Project 3" (and that project's real name). Everything else must be real and pass the global gates (tests, `phase-reviewer`, `security-breaker`, user simulation ≥ 1,000 users, budgets).

## 2. Goals, non-goals, anti-goals

**Goals**
- `/` is the scroll-driven film (title screen → 3 acts, 9 project close-ups with brief card and write-up → credits → actions), as in the approved prototype `.superpowers/film/film-scroll.html`.
- `/fly` is a live 3D flight through the same three worlds; project screens are clickable and open the write-up.
- Every page (Work list, write-up pages, About, Work with me, 404) uses the film's visual language.
- Phones get a designed experience (5.7), not just a fallback; reduced motion and no-JS get a complete, non-video version of the same content.
- Deployable on Cloudflare Pages under the existing CSP, with no new third-party requests.

**Non-goals (this release)**
- The embedding-space dots, steering pad, `/space`, the autopilot story and the security lab UI. Their code (`src/engine`, `src/state`, `ml/`, `src/features/space`, lab) stays in the repo, unused by pages, listed in the backlog to return later. The ML artifacts in `public/data/` are not shipped if nothing imports them.
- Sound.

**Anti-goals (failure even if it works)**
- A heavy page: film first frame must paint fast; no 30 MB download before anything moves.
- The outline/hotspot drifting off the screens (fixed 2026-12-12; must stay fixed, guarded by a test).
- `/fly` looking cheap next to the film (flat lighting, low-poly stand-ins). If baked lighting cannot get close, stop and show the owner before shipping.
- Any metric, award or claim not backed by `content/` or `resume/`.

## 3. Constraints

- **CSP** (`public/_headers`, pinned by `tests/unit/headers.test.ts`): `default-src 'self'; script-src 'self'`. Video must load from a same-origin URL (not `blob:`, which `default-src` blocks for media); no inline scripts; WebGL is fine. No CSP loosening.
- **Cloudflare Pages:** 25 MiB per file, 20,000 files. The current film is 34 MB in one file → must be re-encoded and split.
- **Budgets** (`technical.md` §10): LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, initial JS ≤ 200 KB gz, 60 FPS (no frame > 50 ms) during the film and in `/fly` on the reference laptop, keyboard-only operation, visible focus, reduced motion respected, WCAG 2.2 AA.
- **Content:** write-ups come from `content/projects/*.md` (approved); credits only from `resume/`; no phone/email in the film.
- **Assets:** Poly Haven CC0 models/HDRIs (credited in the film's credits and on About).

## 4. Approaches for "Fly it yourself" (owner picked 1)

1. **Real-time 3D with lighting baked in Blender (picked).** Export each world as glTF, static lighting baked into lightmaps (Cycles bake to a second UV set), sky from the same HDRI, emissive screens as textures, fog for the haze. Close to the film's look, smooth at 60 FPS. Cost: a few days; 15–30 MB per world, loaded only on demand.
2. 360° panoramas at each project: identical to the film and phone-friendly, but no real flight. Rejected by owner.
3. Real-time 3D with live lights, no bake: faster to produce, visibly flatter. Works against the reason for the feature.

## 5. Design

### 5.1 Site shell and theme
- Tokens move from the prototype into `src/styles/tokens.css`: near-black stage, ink `#ede7dd`, dim `#a8a093`, accent amber `#ffd08a`, hairline `rgba(237,231,221,.16)`, panel `#0d0c0b`; 2.39:1 letterbox as the signature on the home and as a framing motif on inner pages.
- Type (owner, 2026-12-12: "the fonts on film look great, will use that"): the film's serif for display and body across the site, JetBrains Mono kept for small labels/data (as the film does with its monospace). The prototype's serif is a system stack (Iowan Old Style / Palatino Linotype / Georgia), which Android lacks; so a free-licence Palatino-style serif is self-hosted (`font-src 'self'`), checked against the film frames for likeness. Instrument Sans is dropped.
- Nav: wordmark + Work, About, Work with me, Fly; "Download résumé" as the one filled action (top-right, as in the film).
- Inner pages restyled, same content and routes: `/work` (project list, lexical search bar kept), `/work/[id]` (write-up; also the no-JS target for every hotspot), `/about`, `/work-with-me` (form unchanged), `404`.
- Removed routes: `/space` → 301 to `/fly` via `public/_redirects`.

### 5.2 Home `/` (the film)
- **Source of truth moves into the repo:** `film/` (committed) holds `filmlib.py`, `act1_shallows.py`, `act2_moon.py`, `act3_heist.py`, `assemble.sh` (rewritten to write into `public/film/`), `page_data.py` (writes `src/data/film.json`, imported at build time, not fetched). Rendered PNG frames stay out of git (`film/act*/` ignored); the encoded videos and posters are committed. `film/README.md` gives the render/assemble commands and times (render ≈ 8 h on the owner PC; `meta` re-export ≈ 45 s per act).
- **Encoding:** one MP4 (H.264, yuv420p, faststart) per act so Act I starts alone; acts 2–3 prefetch after Act I can play. Short GOP for scrubbing (start at `-g 12`; tune). Target ≤ 4 MB per act at 1280×536 (cropped to the letterbox band: the bars are no longer encoded), hard limit 25 MiB. Dissolves between acts are done on the page (crossfade two videos) instead of baked in. The film clock in `film.json` becomes per-act.
- **First paint:** a poster JPEG of Act I frame 1 in the HTML (the LCP element), title text as HTML. Video attaches after first paint.
- **Page script** ported from the prototype into `src/features/film/` (TypeScript modules, unit-tested pure parts: scroll↔time table, track sampler, beat lookup, layout of the brief card). Write-up drawer renders the build-time-sanitised HTML from `content/projects` (same renderer as `/work/[id]`), not runtime-fetched HTML.
- **Hotspots:** quads per frame (as now), outline synced to the drawn frame, clipped click target. Each hotspot is a real link to `/work/[id]` (opens the drawer with JS, navigates without). Keyboard: Tab reaches the current project's "Read the write-up"; a "Skip the film" link jumps to the credits/actions.
- **Framing fix:** the brief card must not cover the screen at 16:9 through 21:9 viewports. Either loosen the band during the focus beats or re-render the focus beats wider (decided by the builder from screenshots; re-render only if needed).
- **Credits and actions:** "Download résumé" → `/resume-mlsec.pdf` (owner let us pick: the film climaxes on security and "then I make them hard to break" is the differentiator; the GenAI résumé stays linked on About); "Work with me" → `/work-with-me`; end links "Fly it yourself" → `/fly`, "All work" → `/work`.
- **Phones:** the chapter player (5.7).
- **Fallbacks:** `prefers-reduced-motion` and no-JS get the **stills version**: title, then for each act its title and each project's close-up still (from the render) with the brief card and a link to the write-up, then the credits as a static list and the actions. Same HTML is server-rendered; the film enhances it.

### 5.3 `/fly`
- WebGL2 required. Desktop/laptop: mouse and keys. Phones/tablets: touch controls when the frame probe passes (5.7). Otherwise the stills list with a short note.
- **Pipeline (in `film/`):** `export_world.py` per act: builds the act's scene with the existing script code, removes the camera animation, bakes lighting (Cycles, lightmap UV per static object, one atlas or a few per world), replaces the animated ocean with a flat plane (water shader in the browser), converts screens to emissive textures (a still of the current placeholder UI, swapped for captures later), exports glTF with meshopt compression and KTX2 textures to `public/fly/act{1,2,3}/`. Haze volumes become three.js fog.
- **Runtime:** three.js (already a dependency; plain three or R3F, builder's call), lazy chunk loaded only on `/fly`. World picker (Builds, Agents, Security), each world loads on demand with progress. Controls: mouse-look + WASD/arrows, drag on trackpad; speed limited; collision only with a ground height and world bounds (no physics engine). Screens: hover highlight, click or Enter opens the same write-up drawer. A "Next project" key/button glides the camera to the next screen (keyboard path). Esc leaves pointer-lock. Reduced motion: no camera inertia or head-bob.
- **Budgets:** 60 FPS on the reference laptop (frame probe as in Phase 5), initial `/fly` JS within budget, per-world download shown before it starts.

### 5.4 Removed and kept
- Remove from pages and the build: story feature, space feature, lab panel UI, the related e2e specs (`story`, `space`, `lab`, `yourturn`) and unit tests that only test removed UI. Keep engine/state/ml code and their unit/pytest tests (they still pass and guard the code for later); mark them "not shipped" in `flow.md`.
- Docs updated in the same change: `idea.md` (positioning: retrieval-defence pitch moves to backlog), `technical.md` (architecture, budgets), `implementation.md` (new phases below), `flow.md`, `testing.md`, `decisions.md`, `STATUS.md`.

### 5.5 Testing and gates
- Unit: film clock/table, sampler (incl. gap hold), beat lookup, card layout, stills data, `/fly` controls maths, headers (unchanged CSP, `_redirects`).
- E2E (Playwright, real CSP, Chromium/Firefox/WebKit): film loads poster then video; outline stability test (from `.superpowers/film/outline-test.cjs`: 0 blinks, 0 px drift while still) on all 9 screens; drawer open/close and focus return; no-JS and reduced-motion stills; keyboard path through all 9 projects; credits and actions reach the centre; `/fly` loads a world, flies, opens a screen's write-up; mobile viewport gets stills.
- Budgets: Lighthouse mobile/desktop on `/`, `/work`, `/fly`; frame probe during film scroll and in `/fly`; file-size test (every file < 25 MiB, film total recorded).
- axe on every page; user simulation rerun (≥ 1,000 users) on the new journeys; `phase-reviewer` per phase; `security-breaker` on the full project.

### 5.6 Phases (to become `implementation.md` entries)
- **F1 Theme + shell:** tokens, type, nav, inner pages restyled, removed routes and redirects, dead e2e removed. Gate: all pages pass axe/hallmark/Lighthouse; no page imports removed features.
- **F2 Film pipeline in repo:** `film/` committed, per-act encode, cropped band, posters, stills, `film.json`. Gate: every file < 25 MiB, total recorded; meta re-export reproduces committed data.
- **F3 Film home:** port page script, drawer, hotspots, credits, fallbacks, framing fix. Gate: e2e + outline test + budgets.
- **F3b Phone film:** portrait encode (A), chapter player, write-up sheet. Gate: owner approves portrait frames (else B: portrait re-render), smooth playback on emulated and real phones, e2e on mobile projects.
- **F4 `/fly`:** export, bake, runtime, desktop and touch controls, fallbacks. Gate: 60 FPS probe (desktop) and probe-gated touch mode, e2e, owner look check against the film.
- **F5 Hardening + launch:** cross-browser, a11y, security-breaker, user-sim, reviews, docs. Gate: global "done" rules.

## 6. Owner answers (2026-12-12)
- Type: the film's serif across the site (5.1).
- Résumé: our pick, ML-security (5.2).
- All other calls in this doc accepted.
- **Phones are a first-class audience** ("it will also be used much"): the whole site must be responsive and the phone version of the film gets real design work, not just a fallback (5.7: try the auto-cropped upright film, fall back to an upright re-render; touch flight controls on phones).

## 5.7 Phones (owner: first-class audience)
Owner picked: **try A, fall back to B** (2026-12-12).
- **A. Upright film in chapters (first try).** From the existing PNG renders, encode a portrait version (target 9:16, about 720×1280, final ratio set by the builder) whose crop window follows the current project's screen (and artifact) using the per-frame `quads`/`boxes` already exported, smoothed so the crop never jerks; between stations it eases to the camera's centre. On phones the film is **played, not scrubbed**: each swipe/scroll step plays forward (or back) to the next chapter boundary (title → each project's focus hold → credits) and holds; the brief card sits below the screen; tap the screen or "Read the write-up" for a full-screen write-up sheet. One file per act, ≤ 3 MB per act target. Rejected for phones: scroll-scrubbing (stutters, battery).
- **Gate for A:** the owner judges portrait frames of all 9 close-ups and the act openers. If the crop loses what matters (screen cut off, artifact gone, composition broken), switch to **B**.
- **B. Upright re-render (fallback).** Add a portrait camera pass to the act scripts (same scenes, cameras re-aimed for 9:16 at each station), render at low priority (≈ 8+ h), encode as in A. Same page behaviour as A.
- Landscape phones and tablets: the desktop film if the viewport is ≥ 900 px wide with a fine pointer; otherwise the chapter player with the landscape encode.
- **`/fly` on phones:** touch controls (drag to look, left-thumb stick to move, tap a screen to open it, "Next project" button), enabled only when a short frame-time probe passes; otherwise the stills version with a note. Lower texture tier (KTX2 half-resolution) for phones.
- **Every page responsive:** checked at 360, 390, 414 and 768 px wide (portrait and landscape): no horizontal scroll, tap targets ≥ 44 px, readable type (≥ 16 px body), the letterbox motif adapts (thinner bars on phones). Budgets measured on Lighthouse mobile with throttling; Playwright mobile projects (Pixel and iPhone emulation, WebKit) in CI; real-device check by the owner (Android + iPhone).

## 7. Left to the builder (calls already made, can be revised)
- GOP length, CRF and band crop size, tuned to the 4 MB/act target while keeping scrubs smooth.
- Whether the framing fix needs a re-render or a looser band.
- three vs R3F in `/fly`; lightmap atlas layout; KTX2 encoder settings.
- Exact water shader for Act I in `/fly`.
- Stills: one JPEG/AVIF per project at the middle of its focus beat, taken from the rendered PNGs, plus one per act opener.
- Prompt bar: drop the `tour` and `share` commands (they drive removed features); keep lexical search and navigation commands. Sitemap lists `/fly`, drops `/space`.
- Baking runs on the owner's PC at low priority like the film render (expect hours per world); scripts must resume after interruption, as `render_all.cmd` does.
- Projects without a write-up (DEEPSIGHT, Jal Drishti, Project 3) appear only in the film and `/fly`, with the "write-up is coming" drawer; not in `/work` until their `content/projects/*.md` exists.
