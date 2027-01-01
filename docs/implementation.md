# Avyakt — Implementation plan

Work phase by phase. A phase starts only when its **Prerequisites** are met and is **Done** only when every **Gate** item passes, the test gate is green, the `phase-reviewer` agent confirms the gate, and (where marked 🔒) the `security-breaker` has no open critical/high findings.

Status values: `not started` · `in progress` · `blocked` · `done`.

Releases: **R1** after Phase 2 (professional portfolio live) · **R2** after Phase 5 (semantic sandbox) · **R3** after Phase 10 (full flagship launch).

**2026-12-12 direction change:** the owner replaced the dots-based site with the three-worlds film (design: `docs/superpowers/specs/2026-12-12-film-site-design.md`, approved). Phases 5, 7 and 8 and Phase 6's lab UI are **superseded**: their UI comes off the site, their engine/state/ML code stays unused in the repo (backlog). Launch is now **Phases F1–F5** below, followed by the user simulation and reviews. Phases 0–3 and 9's hardening still apply where they touch the new pages.

---

## Phase 0 — Content and decisions

**Status:** in progress. Flagship case studies approved by the owner (2026-12-10); featured-project short case studies not started.

**Prerequisites**
- Owner answers in `QUESTIONS.md` (done).

**Tasks**
- [x] Fold answers into `idea.md`, `technical.md`, `content.md`; log decisions in `decisions.md`.
- [x] Confirm the 6 flagships and the featured list; record the owner's role on each team project.
- [x] Answer open questions (Crescendo baseline, GallaSaathi role, draft review: 2026-12-10).
- [x] Write the 6 flagship case studies (problem, built, role, decisions, measured result or limitation, links) in `content/projects/`, using only résumé and README facts; owner reviews each.
- [ ] Short case studies for the featured projects.
- [x] Create the Web3Forms access key (owner; in `.env`).
- [x] Register the domain: `haragam.dev` (owner, 2026-12-27; replaces the planned `haragam.me`).

**Gate (Done when)**
- [x] Phase 0 content questions answered and folded in (Crescendo baseline, GallaSaathi role, draft review). The later Break-side colour question was answered (steel).
- [x] 6 flagship case studies approved by the owner, with no placeholder claims (`tests/unit/content.test.ts`).
- [ ] Every featured project has a short case study or is removed from `content.md`.
- [x] Framework, hosting and form service decided and logged.

---

## Phase 1 — Foundation

**Status:** in progress.
- Local gate is green (at Phase 1 close: lint, typecheck, 50 unit, 3 e2e and 4 ML tests; the suite has grown since).
- `phase-reviewer` (2026-12-10) passed every locally checkable item and found 3 weak tests. All 3 are fixed:
  - stricter `script-src`, plus COOP and HSTS `includeSubDomains` asserted;
  - the token guard now covers named and modern colours, multi-line durations, timers and more file types, and is itself tested; the reduced-motion `0ms` values are asserted;
  - the e2e origin check now compares exact origins.
- Lint and typecheck were added to the gate command.
- Waiting on two owner actions: the first GitHub CI run (after push) and the Cloudflare Pages live-header check.

**Prerequisites**
- Framework and hosting decided (done). Owner has added the GitHub remote.

**Tasks**
- [x] Scaffold Astro 7 + React 19 + TypeScript strictest at the repo root; ESLint, Prettier, Vitest, Playwright, pytest.
- [x] CI (GitHub Actions, `.github/workflows/ci.yml`): install, lint, typecheck, unit, build, e2e, `npm audit --audit-level=high`; ML job on Python 3.12.
- [x] `public/_headers` with CSP, HSTS and hardening headers (pinned by tests).
- [ ] Connect Vercel to the repo and add `haragam.dev` (owner; `docs/deploy-vercel.md`).
- [x] Design tokens from `idea.md` §7 in `src/styles/tokens.css`.
- [x] Commands in `CLAUDE.md`; `flow.md` and `testing.md` describe the real setup.

**Gate (Done when)**
- [ ] `npm ci && npm run lint && npm test && npm run build` pass locally (✅ 2026-12-10) and in CI (pending first push).
- [ ] Live URL serves the shell over HTTPS with CSP and security headers verified (pending Cloudflare Pages).
- [x] Tokens file exists and is the only source of colours and durations (`tests/unit/tokens.test.ts`).

---

## Phase 2 — Directory, land screen, prompt bar, Work with me → **R1** 🔒

**Status:** in progress. Built and locally green (2026-12-10). Started before Phase 1's external items (first CI run, Cloudflare headers) and Phase 0's featured-project write-ups, with the owner's go-ahead ("proceed for next phases"). Design reviews run: hallmark sloplint (0 FAIL), impeccable critique (28/40, fixes applied), impeccable audit. phase-reviewer found 6 gaps (CI key and branch, concurrent-run artefacts, weak keyboard test, Lighthouse tick, Phase 0 wording); all fixed. security-breaker: 0 critical/high. Remaining: the owner's real form submission, then Phase 1's CI run. Known limit: concurrent e2e runs share `dist/` (port and artefacts are per run).

**Prerequisites**
- Phase 1 done (local yes; CI and Cloudflare pending). Phase 0 flagship case studies approved (yes). Web3Forms access key available (yes).

**Tasks**
- [x] Prerendered home: name, headline, Work · Résumé · Work with me (no 3D). Plus the six flagships split Build | Break; flagships whose case study has a measured result (Anchor, Crescendo, Karigar) show that figure.
- [x] Directory (`/work`): Build/Break and domain filters, lexical search, URL state; case-study pages at `/work/<id>`; About (`/about`).
- [x] Résumé links to both PDFs (`/resume-genai.pdf` default, `/resume-mlsec.pdf`).
- [x] Work with me page and form (`/work-with-me`).
- [x] Prompt bar with allowlisted parser: `help`, `whoami`, `work`, `open`, `resume`, `contact`, `hire`, `search`, `clear`.
- [x] Metadata, Open Graph image (`scripts/og.mjs`), sitemap, robots, favicon, 404.
- [x] Run the `hallmark` skill on the landing and Directory; `impeccable` critique and audit.

**Gate (Done when)**
- [x] A visitor understands who the owner is and opens any project or either résumé without the 3D bundle (`tests/e2e/site.spec.ts`).
- [ ] A real test submission reaches the owner's inbox (owner, manual). Error state shown when the service fails (mocked), honeypot and timing tested: done (`tests/unit/hire.test.ts`, `tests/e2e/hire.spec.ts`).
- [x] Prompt parser tests cover allowlist, malformed input and injection-as-text (`tests/unit/prompt.test.ts`, e2e prompt tests).
- [x] Lighthouse: LCP ≤ 2.5 s, CLS ≤ 0.1 on the home page (method recorded in `testing.md`): mobile 1.5 s / 0, desktop 0.4 s / 0.004 on the current build.
- [x] Keyboard-only walkthrough passes; no broken links (e2e keyboard and link tests).
- [x] security-breaker: no open critical/high (2026-12-10: 0 critical/high; F1, F2, F4 fixed; F3, F5 accepted; `docs/security/phase-2.md`).

---

## Phase 3 — Offline ML pipeline

**Status:** in progress. Built and locally green (2026-12-10) on the 6 approved flagship case studies (39 records). Started before Phase 0's featured-project write-ups, at the owner's request; adding them later is a rebuild (`ml/build_index.py`) and the tests force it (corpus hash). `phase-reviewer` (2026-12-10): PASS on all four gate items. It also found weak tests (LOPO exclusion, `heldout_accuracy`, projection mapping, evaluation numbers not recomputed) and stale docs; all fixed. Not marked done only because the Phase 0 featured write-ups (a prerequisite) are pending and the artifacts are not yet committed.

**Prerequisites**
- Phase 0 done (records content stable): flagships yes, featured write-ups pending. Python environment pinned: yes (`ml/.venv`, Python 3.12; `ml/requirements*.txt`).

**Tasks**
- [x] `ml/build_index.py`: records → embeddings (pinned model `all-MiniLM-L6-v2` @ `1110a243…`) → PCA 3D/2D → steering axes → presets → artifacts + manifest (`public/data/`).
- [x] `ml/evaluate_projection.py`, `evaluate_steering.py`: print explained variance, neighbour overlap and axis validation from `evaluation.json` (measured during the build).
- [x] Schema validation for every artifact (`ml/schemas/*.schema.json` + cross-file checks in `ml/avyakt_ml/schema.py`), run on every build and in pytest.

**Gate (Done when)**
- [x] Rebuilding from the same inputs produces byte-identical artifacts: `ml/build_index.py --check` → "identical" with the real model (2026-12-10); `test_pipeline_is_byte_identical_across_rebuilds_and_passes_schemas` in CI with a fake encoder.
- [x] pytest covers normalisation, PCA mapping, steering maths, schema checks (`ml/tests/test_pipeline.py`).
- [x] `evaluation.json` holds real measured values; weak axes disabled or labelled. Both axes pass (security 6/6 leave-one-project-out, research 4/4 held-out phrases) but on fewer than 10 checks, so both are labelled `experimental`.
- [x] No private data in `public/data/`: `test_no_private_data_in_public_artifacts` plus a manual review (recorded in `testing.md`).

---

## Phase 4 — Browser engine and state

**Status:** in progress. Built and locally green (2026-12-11); awaiting `phase-reviewer`. Nothing in the UI uses it yet (Phase 5 mounts it).

**Prerequisites**
- Phase 3 artifacts: yes (uncommitted until the owner commits).

**Tasks**
- [x] `engine/semantic`: cosine top-k, deterministic tie-break, parent aggregation, steering, projection (`src/engine/semantic/{rank,steer,project,vector}.ts`).
- [x] `state`: `SpaceState`, reducer, URL codec with allowlist and clamping (`src/state/{types,reducer,url}.ts`).
- [x] Artifact loader with validation and Directory fallback (`src/engine/semantic/{load,validate}.ts`: fixed paths, SHA-256 against the manifest, size cap, timeout; any failure → `{ ok: false, fallback: '/work' }`).

**Gate (Done when)**
- [x] Parity tests: browser ranking and projection match Python reference outputs for every preset. `tests/unit/engine.test.ts`: every preset's ranking equals `queries.json`; every record's projection equals `projection.json`; 162 steered cases (6 presets × 27 pad positions) equal `tests/fixtures/parity.json`, written by `ml/parity_fixture.py` and kept fresh by `ml/tests/test_parity.py`.
- [x] URL codec round-trips; invalid input falls back to defaults (fuzzed). `tests/unit/state.test.ts`: 5,000 random valid states round-trip; 10,000 hostile URLs and 3,000 near-miss numbers always decode to a valid state; 17 named invalid inputs fall back.
- [x] Engine has no React/Three imports (lint rule or test). ESLint `no-restricted-imports` on `src/engine/**` and `src/state/**`, plus `tests/unit/engineBoundary.test.ts` (import scan, and the rule fires on a probe).

---

## Phase 5 — Space sandbox → **R2**

**Status:** superseded by the film site (2026-12-12); `/space` redirects to `/fly`. Previously: in progress. Built and locally green (2026-12-11) at `/space`; reviews (`phase-reviewer`, `security-breaker`) deferred to the batch the owner chose (QUESTIONS.md, 2026-12-11).

**Prerequisites**
- Phase 4 done: built, review pending (same batch).

**Tasks**
- [x] Scene: real points, region labels, flagship labels with leaders, floor grid, neighbour lines, click-to-fly camera (`src/features/space/scene/Scene.tsx`, lazy chunk).
- [x] Preset chips, 2D steering pad with live equation, ranked list (`src/features/space/ui.ts`).
- [x] Drawer: case study + "Why this?" (scores, neighbours, steering contribution, projection caveat).
- [x] Mobile 2D view (`map2d.ts`, SVG of PCA 1–2); WebGL-failure and artifact-failure fallback to the Directory link.

**Gate (Done when)**
- [x] Every scene action has a non-3D equivalent: select = ranked-list button, query = radios, steer = two range inputs + reset, drawer tabs and Escape by keyboard (`tests/e2e/space.spec.ts` keyboard-only and no-WebGL tests; axe: no serious violations).
- [x] Rankings on screen equal engine output (E2E check on presets): every preset, keyboard and pointer steering, and shared URLs (`tests/e2e/space.spec.ts`).
- [x] 60 FPS target met on the reference laptop (recorded); mobile 2D usable. `scripts/fps.mjs` 2026-12-11, Intel Arc (D3D11), headless Chrome: max frame 7.1 ms, 0 frames over 20 ms (`testing.md`). Mobile: 2D map, no 3D download, tap opens a project (e2e at 390 px and 320 px).

---

## Phase 6 — Security lab 🔒

**Status:** lab UI superseded (2026-12-12; engine code kept, not shipped). Previously: in progress. Built and locally green (2026-12-11); `phase-reviewer` and `security-breaker` deferred to the review batch (QUESTIONS.md). Fixtures and judgments approved by the owner (2026-12-11).

**Prerequisites**
- Phase 5 done (built, review pending). Lab fixtures and relevance judgments agreed with the owner: yes (`content/lab/fixtures.yaml`).

**Tasks**
- [x] Synthetic fixtures incl. one relevant-but-unverified record; relevance judgments for lab presets (`content/lab/fixtures.yaml` → `public/data/lab-fixtures.json`).
- [x] `engine/lab`: index copy, poison, provenance filter, metrics (`src/engine/lab/index.ts`; mirrors `ml/avyakt_ml/lab.py`).
- [x] `ml/evaluate_security.py`: offline reference results (stored in `evaluation.json` → `lab`).
- [x] Lab switch UI, rank deltas, metrics card, reset (`src/features/space/labPanel.ts`, `ui.ts`; fixtures on the 2D and 3D maps).

**Gate (Done when)**
- [x] In-browser lab metrics match offline references exactly: `tests/unit/lab.test.ts` (every query × state: top-k ids, contamination, share, recall; aggregates, retention, false rejections, to 6 decimals) and `tests/e2e/lab.spec.ts` (on-screen top k and counts per query and state; summary numbers). `ml/tests/test_lab.py` recomputes the reference from the committed vectors.
- [x] Reset restores the exact clean state; live index never mutated (test): byte digest of the index unchanged after 20 rounds of every lab action, deep-frozen index works (`lab.test.ts`); list text identical after poison → defend → reset (`lab.spec.ts`).
- [x] No network request from any lab action (E2E network assertion): `lab.spec.ts` "no lab action makes a network request".
- [x] Threat model and limitations visible in the UI: `lab.spec.ts`.
- [ ] security-breaker: no open critical/high. Deferred: sub-agents blocked (owner chose batch review).

---

## Phase 7 — Autopilot story

**Status:** superseded by the film home (2026-12-12). Previously: in progress. Built and locally green (2026-12-11) on `/` (owner: the home becomes the story); reviews deferred to the batch.

**Prerequisites**
- Phase 6 done (built, review pending). Storyboard v2 approved (done 2026-12-10).

**Tasks**
- [x] `story.json` with the 13 legs from `idea.md` §4 (6 flagship stops): `content/story.yaml` → `ml/avyakt_ml/story.py` (flagship captions copied from case-study front matter; waypoints from the projection).
- [x] Autoscroll controller (scroll = progress), pause on input, idle resume, Pause/Skip, leg hashes (`src/features/story/{progress,controller}.ts`).
- [x] Flight spline from real waypoints; capped speed and banking (`StoryRig` in `Scene.tsx`: centripetal Catmull-Rom, 2.5 units/s cap, no roll).
- [x] Captions, flagship cards, Close leg CTAs; reduced-motion crossfade path (`src/pages/index.astro`, `src/features/story/mount.ts`; Recall/Poison/Defend numbers computed live by the engine).

**Gate (Done when)**
- [x] A visitor who touches nothing sees identity in ≤10 s, six flagships, Poison and Defend by ~78 s, and Your turn by ~92 s (Playwright timed run): `tests/e2e/story.spec.ts` "a visitor who touches nothing…" (every leg in order; poison < 66 s, defend < 74 s, close < 82 s, Your turn 85–97 s).
- [x] 60 FPS budget holds through the whole autopilot on the reference laptop (trace recorded): `node scripts/fps.mjs --story` 2026-12-11, 13,360 frames, p99 7.1 ms, max 48.6 ms, 0 frames > 50 ms (`testing.md`).
- [x] Pause, Skip, Résumé and Work with me work at every leg: `story.spec.ts` (control bar at all 13 legs; Pause holds 5 s; Play; Skip; Work with me navigates).
- [x] Each leg deep link opens in the right state; back button works: `story.spec.ts` (all 13 deep links, paused, current leg, Poison shows synthetic records; Skip then Back returns).
- [x] Reduced motion: no autopilot or camera flight: `story.spec.ts` (autopilot off, no scroll in 3 s, Pause hidden; `StoryRig` cuts to each leg's view).

---

## Phase 8 — Your turn, sharing, polish

**Status:** superseded by the film home and `/fly` (2026-12-12). Previously: manual. Built and green (2026-12-11), owner's fonts in. Left: the owner's sign-off on type and motion (manual), signature-moment tuning from that feedback, and the impeccable pass plus phase-reviewer (review batch).

**Prerequisites**
- Phase 7 done (built, review pending).

**Tasks**
- [x] Your turn hand-off; free flight controller (desktop); Replay tour. Your turn leg → "Open the map" (`/space`) and "Replay the tour"; free flight on `/space` (`src/features/flight/flight.ts`, `FlightRig` in `Scene.tsx`, Fly button and F key).
- [x] Share URL + `share` command (`/space` "Share this view"; prompt `share` and `tour`).
- [x] **Final typography** (owner wants better fonts): shortlist 3 pairings, owner picks, update tokens. Owner picked Instrument Sans + JetBrains Mono (2026-12-11); tokens, imports and the OG image updated.
- [ ] Signature moments tuned (assembly, flight feel, neighbour lines, live equation, poison/defend). After the type pick.
- [ ] Run `impeccable` critique/polish pass on the full experience. Deferred: review batch.

**Gate (Done when)**
- [x] Free flight never captures keys from inputs; Esc always releases (tests): `tests/unit/flight.test.ts`, `tests/e2e/yourturn.spec.ts` (keys dispatched from a slider are not prevented and do not move the camera; Esc from inside the slider ends flight; F toggles only outside fields).
- [x] Shared URL reproduces the exact state: `yourturn.spec.ts` (preset, pad, lab, selection: list, drawer, equation and lab metrics identical in a fresh context).
- [ ] Owner signs off on type and motion.

---

## Phase 9 — Hardening 🔒

**Status:** manual. Built and locally green (2026-12-11). Left: real-device checks (Android, iOS) by the owner, screen-reader pass, and the deferred `security-breaker` + `phase-reviewer` (review batch).

**Prerequisites**
- Phase 8 done: manual items only (owner sign-off on type and motion); the hardening work does not depend on it.

**Tasks**
- [x] Performance pass against budgets; bundle analysis. Fixes: 2D map prerendered at build (`map2dSvg.ts`), story layout from first paint with a `<noscript>` fallback, boot modules loaded after `load`, artifacts fetched after first paint. Initial JS per page ≤ 17 KB gzip.
- [x] Accessibility audit (keyboard, screen reader, reduced motion, contrast): axe on every page and the interactive states (`tests/e2e/a11y.spec.ts`), `--contam` lightened to 4.97:1, stray `aria-label` removed. Screen-reader pass: manual (testing.md).
- [x] Security review: CSP, headers, dependency audit, artifact privacy review. CSP unchanged (no new origins); `npm audit --omit=dev`: 0 high/critical, 4 moderate in build-time tooling (svgo/css-what via astro, as in Phase 2); every `public/data` file is covered by the privacy test; lab fixtures and story text reviewed (approved content only).
- [ ] Cross-browser and real-device testing (Chrome, Firefox, Safari, Android, iOS). Chromium, Firefox and WebKit automated (`tests/e2e/xbrowser.spec.ts`); Android and iOS devices: manual.

**Gate (Done when)**
- [x] All budgets in `technical.md` §10 met and recorded (`testing.md` "Budget record (Phase 9)").
- [ ] No critical/high from security-breaker; no blocker a11y issues. axe: no serious/critical on any page. security-breaker: deferred (review batch).

---

## Phase 10 — User simulation and launch → **R3**

**Status:** manual. Simulation passed (2026-12-11). Left: owner approval of Avyakt's case study (`content/projects/avyakt.md`), 2–3 real reviewers, full-project `security-breaker` and `phase-reviewer` (review batch).

**Prerequisites**
- Phase 9 done: manual items only (devices, screen reader).

**Tasks**
- [x] `user-sim` skill: ≥1,000 simulated visitors (recruiter, reviewer, client, mobile, reduced-motion, keyboard-only, no-WebGL personas): `sim/run_sim.mjs`, `sim/users.md`; report `docs/user-sim-report.md`.
- [x] Turn every failure cluster into a reproducing test and fix it: round 1 had no failures.
- [ ] Publish Avyakt's own case study (architecture, evaluation, limitations). Draft written from measured results; waits for owner approval.
- [ ] Real reviewers (2–3 people) try it; record feedback. Manual.

**Gate (Done when)**
- [x] User-sim pass bar met; all clusters fixed with tests: 1,000/1,000 users, 0 crashes, 0 failures, 109/109 invalid inputs rejected, p95 journey 1.8 s (target 8 s), p95 `/space` ready 0.7 s (target 3 s).
- [ ] `idea.md` §8 success criteria checked with real reviewers.

## Film site phases (design: `docs/superpowers/specs/2026-12-12-film-site-design.md`)

Order: F1 → F2 → F3 → F3b → F4 → F5. Placeholders the owner fills later (9 screen captures; write-ups and real name for DEEPSIGHT, Jal Drishti, "Project 3") never block a gate.

### Phase F1 — Theme and shell (phones first-class)
**Status:** built and staged 2026-12-12 (plan `docs/superpowers/plans/2026-12-12-f1-theme-and-shell.md`); every gate item measured green (axe on 7 pages + 6 at 390 px, sloplint 0 FAIL/0 REFLEX on 7 routes, Lighthouse mobile/desktop in `testing.md`, `responsive.spec.ts` 8 viewports × 7 pages, `shipped.test.ts`, CSP test); **awaiting `phase-reviewer`** (blocked while the context-mode hook rewrites Agent prompts in auto mode).
**Tasks:** film tokens in `tokens.css`; self-hosted Palatino-style serif (free licence) + JetBrains Mono for labels; nav (Work, About, Work with me, Fly, Download résumé → `/resume-mlsec.pdf`); restyle `/work`, `/work/[id]`, `/about`, `/work-with-me`, `404`; remove story/space/lab UI from pages and the build; `/space` → `/fly` in `public/_redirects`; prompt bar without `tour`/`share`; sitemap; delete e2e specs for removed UI.
**Done when:** every page passes axe, hallmark sloplint (0 FAIL) and Lighthouse (mobile and desktop) budgets; no horizontal scroll and tap targets ≥ 44 px at 360/390/414/768 px; no page imports removed features; CSP unchanged and its test green.

### Phase F2 — Film pipeline in the repo
**Status:** built and staged 2026-12-12 (plan `docs/superpowers/plans/2026-12-12-f2-film-pipeline.md`): `film/` scripts and metas, per-act encodes 3.5 / 4.5 / 4.2 MB (every file < 25 MiB; total recorded in `testing.md`), posters, openers, stills, `src/data/film.json` + per-act tracks; `page_data.py --check` identical and pinned by pytest; Blender `meta` re-export of Act I from `film/` byte-identical. Act II is 0.5 MB over the 4 MB target (ruling in `decisions.md`). **Awaiting `phase-reviewer`.**
**Tasks:** move `.superpowers/film/` scripts into `film/` (committed; PNG frames ignored); per-act encodes cropped to the band; posters; per-project stills; `src/data/film.json` (per-act clock, beats, boxes, quads, write-ups from `content/`); `film/README.md`.
**Done when:** every file < 25 MiB and the film total recorded in `testing.md`; `meta` re-export reproduces committed `film.json`; test pins the file-size limit.

### Phase F3 — Film home (desktop and landscape)
**Status:** built and staged 2026-12-12 (plan `docs/superpowers/plans/2026-12-12-f3-film-home.md`, ledger `.superpowers/sdd/2026-12-12-f3-film-home/progress.md`): every gate item measured green (film e2e incl. outline test on all 9 screens, cross-browser film smoke, LCP 0.8 s desktop / 2.4 s mobile, CLS 0, 16.7 ms frames in a slow scroll; owner preview: smooth). Owner-driven changes: push-in with blurred scene, credits on black, special thanks, journey photos, GOP 2 + in-memory acts. **Awaiting `phase-reviewer`.**
**Tasks:** port the page script to `src/features/film/` (TypeScript, pure parts unit-tested); poster-first load, per-act videos with page crossfades; hotspots as real links to `/work/[id]`; write-up drawer with build-time HTML; brief card that never covers the screen (16:9–21:9); credits; actions; "Skip the film"; stills version for reduced motion and no-JS.
**Done when:** e2e (Chromium, Firefox, WebKit) for load, drawer + focus return, keyboard path through all 9 projects, credits/actions, no-JS and reduced-motion stills; outline test on all 9 screens (0 blinks, 0 px drift while still); LCP ≤ 2.5 s, no frame > 50 ms during scroll.

### Phase F3b — Phone film
**Status:** built and staged 2026-12-12 (plan `docs/superpowers/plans/2026-12-12-f3b-phone-film.md`): owner chose a **4:3** chapter player (9:16 proof cut every screen title; proofs `.superpowers/sdd/f3b-proofs/`), phone acts 1.8 / 2.7 / 2.8 MB, `tests/e2e/phone.spec.ts` green on Pixel 7 and iPhone 13 emulation (13 tests), playback probe 16.7 ms every frame (0 over 50 ms). **Open:** owner real-device check (Android + iPhone); `phase-reviewer`.
**Tasks:** portrait encode whose crop follows the screens (approach A); chapter player (swipe plays to the next chapter and holds); card below the screen; full-screen write-up sheet; landscape-phone path.
**Done when:** the owner approves portrait frames of all 9 close-ups and act openers (if not: approach B, upright re-render, then re-check); e2e on Pixel and iPhone emulation; smooth playback (no frame > 50 ms) in the mobile trace; ≤ 3 MB per act; owner check on a real Android phone and iPhone.

### Phase F4 — Fly it yourself (`/fly`)
**Status:** built 2026-12-12; gate items met except the owner look check and phase-reviewer (probe 0 frames > 50 ms on desktop and touch; touch e2e on Pixel 7 emulation; e2e load/move/open). See `STATUS.md`. Deviations: no meshopt/KTX2 (CSP forbids WASM; KHR_mesh_quantization and WebP instead); baked lighting only on procedural/untextured objects.
**Tasks:** `film/export_world.py` per act (baked lightmaps, flat water plane, emissive screen textures, meshopt + KTX2, resumable at low priority); three.js runtime (lazy chunk); world picker with download size and progress; mouse/keys controls; touch controls (look drag, thumb stick, tap screen, Next project) behind a frame probe; write-up drawer/sheet; fallback stills.
**Done when:** 60 FPS probe on the reference laptop (no frame > 50 ms); touch mode on emulated phones; e2e (load a world, move, open a screen); owner look check against the film (stop and show if it looks cheap).

### Phase F5 — Hardening and launch 🔒
**Status:** built 2026-12-13; waiting on the owner's real-device check, and on `phase-reviewer` (F1–F5) and full-project `security-breaker`, which a hook blocks (self-review: `docs/security/f5.md`). Sim 994/1,000 (`docs/user-sim-report.md`); budgets met (`testing.md` "Budget record (F5)").
**Tasks:** cross-browser and mobile matrix; axe everywhere; budgets re-recorded; user simulation (≥ 1,000 users) on the new journeys; `phase-reviewer` for F1–F4; full-project `security-breaker`; docs (idea, technical, flow, testing) rewritten for the film site.
**Done when:** global done rules pass; no open critical/high security findings; owner real-device check.

---

## Backlog (after launch, never blocks release)

Third steering axis · PCA/UMAP comparison · browser-local semantic query embeddings · query-sensitivity demo · hybrid ranking and anomaly-score baselines · Anchor/Crescendo activation inspector from publication-safe artifacts · the dots: embedding-space sandbox, autopilot story, steering and the poisoning lab (code kept, superseded 2026-12-12).

## Recruitment refinement, December 2026

Status: implemented locally, release gate open. WebGL and emulated phone checks timed out, and independent review exhausted its credits. See STATUS.md for traces and the resume point. Done when first-visit and stills paths reach flagship work immediately, both r�sum� variants and recruitment contact work, the three research summaries distinguish evaluated results from limitations, inactive film links are inert, and the consent-based scene score survives interrupted transitions and navigation. Run the full gate, browser checks and user simulation before sign-off.

## Professional refinement, December 2026

**Status:** built; verification recorded in STATUS.md.

**Done when:**

- [x] The title card shows specialisation, availability and both actions at six viewports; the sound question leads to `/work` without waiting.
- [x] Résumé selector, sticky content nav and recruitment contact work by keyboard and touch; the freelance form is unchanged.
- [x] The three flagships show problem, contribution and one real artifact; filters and URL state still work.
- [x] HORIZON, Anchor, Crescendo and Karigar claims match their public artifacts everywhere they appear.
- [x] About has the DRDO results, evidence-linked capabilities, categorised recognitions and Writing.
- [x] `/work/avyakt` and the credits block exist, and the README has real images.
- [x] Chapter jumps are covered by a per-frame test.
- [ ] Full gate and `phase-reviewer` pass.

## Discoverability (0–13) · PASS

Done when the audit records live evidence, canonical static pages and verified project information work without JS, connected schema, feeds, agent resources and gated analytics pass browser checks, documentation covers publishing and monitoring, full gate and simulation pass and independent reviews clear. External deployment and indexing excluded.

## Release verification · PASS

Done when the original /fly interaction passes unchanged, the active and idle GPU probe proves redraws on interaction without stationary submissions, an independent crawler checks all production artifacts and records visible text, analytics limits and missing content are documented, and the full test gate, simulation and phase review pass. No deployment.

2027-01-01 · Independent phase-reviewer PASS for both phases. Full gate passed with 598 unit, 292 browser and 93 Python tests and zero skips. The original /fly test passed in 16.0s. Production rebuild, crawler, idle and active draw probe, security recheck and 1,000-session simulation all passed. See release-readiness.md.
