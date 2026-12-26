# STATUS

## Resume here (2026-12-26)

Review the local recruitment refinement on top of commit `8467181`. The audit and Codex handoff were located in Downloads. The acceptance checklist in the handoff, the owner's instructions and the repository mobile checklist guided verification. A separate final-release-checklist attachment was not located. The Adaptive Score V3 ZIP is in the repository root.

The homepage and audio gate now lead directly to the three flagship write-ups. The header exposes both PDFs. The contact page has an internship/research email path, and the About page qualifies the competition list and public team role. Research wording, scene transitions and audio teardown are updated. Production is unchanged. Screenshots are under `output/playwright/`. The security reviewer closed its single low consent-race finding after a regression test. See the refinement sections in implementation, decisions, flow, testing and user-sim-report. Release sign-off is blocked. The first full browser diagnostic passed 248 of 250 cases. In the latest Stop-hook run the WebGL interaction and emulated phone tests timed out, including the phone first-tap timing assertion. The hook did not pass. The reviewer verified the recruitment and research changes against the source but ran out of workspace credits before giving a final phase verdict. Resume with the traces in `test-results/run-22728/` and `test-results/phase-review-final-hook.txt`. Reproduce the failing cases on a machine with a working hardware renderer, rerun the full gate, and obtain the independent verdict before release. Physical-device listening and screen-reader checks require owner review.

The score-credit follow-up enlarges the composer attribution on desktop and phone and adds the owner's family to Special thanks. Tests cover both plate sizes and the acknowledgement. The broader release gate above remains open.

### Refinement file manifest

Paths below include generated artifacts, tests and capture files. `AGENTS.md` and `README.md` received formatter-only edits to files supplied separately. The pre-existing magazine PDF is outside this change.

- `AGENTS.md`
- `README.md`
- `content/projects/anchor.md`
- `content/projects/crescendo-defence.md`
- `content/projects/horizon.md`
- `docs/STATUS.md`
- `docs/decisions.md`
- `docs/flow.md`
- `docs/implementation.md`
- `docs/testing.md`
- `docs/user-sim-report.md`
- `output/playwright/after-anchor.png`
- `output/playwright/after-deepsight.png`
- `output/playwright/after-fly.png`
- `output/playwright/after-gate.png`
- `output/playwright/after-hero.png`
- `output/playwright/after-hire.png`
- `output/playwright/after-karigar.png`
- `output/playwright/after-mobile.png`
- `output/playwright/after-results.png`
- `output/playwright/after-sonicscript.png`
- `output/playwright/after-work.png`
- `output/playwright/before-anchor.png`
- `output/playwright/before-deepsight.png`
- `output/playwright/before-fly.png`
- `output/playwright/before-gate.png`
- `output/playwright/before-hero.png`
- `output/playwright/before-hire.png`
- `output/playwright/before-karigar.png`
- `output/playwright/before-mobile.png`
- `output/playwright/before-results.png`
- `output/playwright/before-sonicscript.png`
- `output/playwright/before-work.png`
- `output/playwright/local-fly-fallback.png`
- `output/playwright/local-terminal.png`
- `output/playwright/production-fly-fallback.png`
- `output/playwright/production-terminal.png`
- `playwright.config.ts`
- `public/data/embeddings.json`
- `public/data/evaluation.json`
- `public/data/manifest.json`
- `public/data/projection.json`
- `public/data/queries.json`
- `public/data/records.json`
- `public/data/steering.json`
- `public/data/story.json`
- `sim/refinement.mjs`
- `sim/users.md`
- `src/components/Nav.astro`
- `src/components/film/FilmStage.astro`
- `src/components/film/SoundGate.astro`
- `src/features/film/mount.ts`
- `src/features/film/sound.ts`
- `src/features/film/soundSwitch.ts`
- `src/lib/credits.ts`
- `src/lib/site.ts`
- `src/styles/global.css`
- `src/pages/about.astro`
- `src/pages/fly.astro`
- `src/pages/index.astro`
- `src/pages/work-with-me.astro`
- `tests/e2e/film.spec.ts`
- `tests/e2e/home.spec.ts`
- `tests/e2e/phone.spec.ts`
- `tests/e2e/fly.spec.ts`
- `tests/e2e/mobile-checklist.spec.ts`
- `tests/e2e/refinement.spec.ts`
- `tests/e2e/shell.spec.ts`
- `tests/fixtures/parity.json`
- `tests/unit/sound.test.ts`

## Historical status

**Last updated:** 2026-12-12 (film site design approved; docs finalized; next: write the plan, then Phase F1)

## RESUME HERE (2026-12-13)
- **Latest (2026-12-14):** sound question + whole-film preload (desktop and phones) + bigger Music switch built and tested (`decisions.md` 2026-12-14). Staged; owner: try it in a private window, then `/quiz`, commit, push.
- **NOW (2026-12-14): HQ re-render DONE and encoded.** 714/714/914 frames, no log errors; `page_data.py --check` identical (camera unchanged); `encode.py` (plain): act1 6.68 MB, act2 7.69 MB, act3 6.88 MB (smaller than the patched 8.15/8.66/8.85), phone 1.80/2.23/2.13 MB; posters, openers, stills regenerated. Real screens are in the render now, so `film/patched/` is obsolete. Owner: review the film locally, then `/quiz`, commit, push (Render deploys). After acceptance delete `film/prev-2026-12-13/`, `film/partial-render-2026-12-13/`, `film/patched/` (all git-ignored).
- **v2 (owner 2026-12-14): art direction.** Agreed direction (Claude's review of the owner's pasted critique): keep the three worlds and the real screens; build the screens into each world instead of monitors on stands; compose the nine holds like posters; one grade and palette across acts; match cuts between acts; maybe one recurring motif. Prototype one hold first, compare stills, then decide.
- **Done before the render (2026-12-13, all staged, gate green: 542 unit, 236 e2e, 83 ML):** hosting → Render (`render.yaml` generated from `_headers`/`_redirects`; owner sets it up); `/work` tiers Flagship (Anchor, Karigar, SonicScript) / Research / Archive; phones: normal page + "View in 3D" full-screen dialog (controls at the bottom, Back closes it, single-tap controls, loading guard); laptop jitter: ambient glow's CSS blur removed (24 % → 0.4 % slow frames), all acts preloaded into memory after Act I; mobile checklist automated (`mobile-checklist.spec.ts`).
- **Next (2026-12-13):** everything in `docs/last-lap.md` except lighting and the re-render is done or waiting on the owner. **Owner now:** check the site in action (local preview) and list fixes; then the render round: one preview frame per project hold with the real screens → owner check → lighting (`last-lap.md` C) → full re-render (≈8 h) → meta, `page_data.py`, `encode.py`, stills/posters, `/fly` re-export, `og.png`, budgets, sim re-run. Owner-only items: real devices, a real form enquiry, Avyakt case study yes/no, dots-era code keep/remove, `/quiz` + commit + push, Cloudflare + DNS. `phase-reviewer` and the full-project `security-breaker` stay blocked in auto mode (the context-mode hook rewrites Agent prompts).
- **Site shows the real screens now (2026-12-13)** via the 2D patch (`film/patch_screens.py` → `encode.py --src film/patched`); the full re-render later replaces it (then plain `encode.py`).
- **Screens (2026-12-13):** preview frames of all nine holds render with the real captures (contact sheet shown to the owner). The site shows them only after the full re-render + encode. SonicScript capture redone (full Mix Report at 3:2). Karigar now the owner's title card. All nine screens checked in preview frames; next: the full re-render (after the lighting pass if the owner wants it first).
- **Deploy (2026-12-13):** owner committed `9a34332` and connected Cloudflare Workers Builds; the build passed, the deploy failed on Wrangler's auto-setup. Fix staged: `wrangler.jsonc` (static assets from `./dist`). Owner: commit, push, redeploy; then add the domain and `PUBLIC_WEB3FORMS_KEY` as a build variable.
- **Done 2026-12-13:** 9 real captures wired into the act scripts (not rendered); Project 3 = MarketTrace; White-Box Composer renamed SonicScript (id `sonicscript`, 301 from the old URL); write-ups for DEEPSIGHT, Jal Drishti, MarketTrace (all 9 film projects written; ML index 59 records); owner's adaptive score (opening/act1-3/closing + sweep, FLAC) with a Music/Mute switch and "Avyakt Radio" card, credit "Score by SonicScript"; /work lists 25 projects with GitHub/live links; head-band, drawer-position and drawer-overlap fixes; day cache for /film, /fly, /audio.
- **F5 built (2026-12-13); F5 is the last phase (only the backlog follows).** Done: docs rewritten for the film site (`idea.md`, `technical.md`; dots versions in `docs/archive/`; stale § references repointed); 1,000-user sim on the film journeys, 3 rounds, final 994/1,000 (the 6 are load-only, pass alone; `docs/user-sim-report.md`); two fixes from it: film still + card while an act downloads, phone Act I video after load (mobile LCP 2.9 → 2.1 s); axe on every page desktop + 390 px; Lighthouse and JS budgets met (`testing.md` "Budget record (F5)"); security self-review `docs/security/f5.md` (0 critical/high; 4 moderate build-time npm advisories accepted). **Open:** owner deploys to Cloudflare Pages and checks real devices (`testing.md` "Your manual checks" 3–4); `phase-reviewer` F1–F5 + full-project `security-breaker` (blocked by the context-mode hook under auto mode); commit after `/quiz`.
- **Direction:** the site becomes the three-worlds film. Approved design: `docs/superpowers/specs/2026-12-12-film-site-design.md`. Phases: `implementation.md` → "Film site phases" F1 → F2 → F3 → F3b → F4 → F5. Phases 5, 7, 8 and the Phase 6 lab UI are superseded (code kept, not shipped).
- **Owner decisions 2026-12-12:** film flow final; no dots anywhere; film serif across the site (self-hosted Palatino-style); "Download résumé" → ML-security PDF; Fly it yourself = live 3D of the three worlds with baked lighting (approach 1); phones first-class: auto-cropped upright film in chapters, fall back to an upright re-render if the owner rejects the crop; touch flight controls on phones; all other calls in the design accepted. Placeholders (9 screen captures; DEEPSIGHT, Jal Drishti, "Project 3" write-ups/name) are filled by the owner later and never block a gate.
- **F1 built and staged (2026-12-12):** film palette and Domitian serif, new nav with the amber "Download résumé" (ML security), home as the server-rendered acts/credits/actions skeleton, `/fly` placeholder, `/space` → `/fly` 301, prompt without tour/share, story/space/lab UI out of the build (code kept, `dist/data/` dropped), inner pages restyled with the letterbox head band, phone-width test. Full gate green (lint, check, 421 unit, 127 e2e, 54 ML). Ledger: `.superpowers/sdd/2026-12-12-f1-theme-and-shell/progress.md` (rulings listed there). Awaiting `phase-reviewer`.
- **F2 built and staged (2026-12-12):** `film/` (scripts, metas, README; frames and assets local), per-act MP4s 3.5 / 4.5 / 4.2 MB, posters, openers, stills, `src/data/film.json` + `public/film/tracks-act<n>.json`, pytest `film/tests` in `test:ml` and CI. Gate green (426 unit, 127 e2e, 67 pytest). Ledger `.superpowers/sdd/2026-12-12-f2-film-pipeline/progress.md`. Awaiting `phase-reviewer`.
- **F3 film home built and staged (2026-12-12), gate green:** `src/features/film/` (clock, table, track, beats, layout, smooth, drawer, mount), stills version, credits with special thanks, teams and 12 journey photos (`public/credits/`; originals in git-ignored `photos/`), acts fetched whole into `blob:` (GOP 2), Acts II–III lazy, CLS 0, WebKit plays the streamed file. Owner: "looks smooth now". Owner content changes 2026-12-12 done (act heading for the whole act; narration lines removed; Absar Ansari, Byte Society and Team Research Nexus; IGDTUW, The Corporate Glitch, Verdict) — Verdict: Winner (owner). Ledger `.superpowers/sdd/2026-12-12-f3-film-home/progress.md`. Awaiting `phase-reviewer`.
- **F3b phone film built and staged (2026-12-12):** 4:3 chapter player (`src/features/film/{chapters,phone}.ts`, `src/components/film/PhonePlayer.astro`, `python film/encode.py --only phone`), e2e on Pixel 7 + iPhone 13 emulation, 0 frames over 50 ms. Open: owner real-device check.
- **F4 `/fly` built, waiting on the owner's look check (2026-12-12):** `film/export_world.py` (Blender; Cycles bakes on the GPU via oneAPI) → raw `film/fly/act<n>/` (git-ignored) → `python film/fly_assets.py [act]` → `public/fly/act<n>/` (6.3 / 5.1 / 8.1 MB). Runtime `src/features/fly/{controls,world,mount}.ts`, page `src/pages/fly.astro`, e2e `tests/e2e/fly.spec.ts` (10). Look check, live vs film at every hold: `.superpowers/sdd/f4-look/cmp{1,2,3}.png`. Act I close, Act II matches; Act III, after the owner chose option (a): real brick (the film's box-projected brick and street written into UVs by `film/uvbox.py`, windows as an emissive texture), night levels via `envScale`/`lightScale`; still missing the film's pink neon bloom (a compositor effect). Frame probe (Arc iGPU, 144 Hz, Next ×3 + flight): all worlds 0 frames over 50 ms after precompiling shaders and textures; touch (Pixel 7 emulation) 0 over 50 ms. Open: owner look check, `phase-reviewer`. Then F5.
- **F5 started (2026-12-13).** Owner: everything else on the site is fine; go ahead with F5. Fixed on the way: `/work-with-me` header band painted over Name/Email/Phone on wide screens (pixel test in `hire.spec.ts`). F5 order: (1) `phase-reviewer` F1-F4 and full-project `security-breaker`: **blocked**, a context-mode hook rewrites the Agent prompt after auto mode checks it, so auto mode refuses (owner can disable the hook or approve outside auto mode); (2) rewrite `sim/` for the film journeys (home film desktop + phone player, write-up drawer, /work, /about, /work-with-me form, /fly picker + no-WebGL + slow phone, 404, reduced motion, keyboard), 1,000 users, fix every cluster; (3) cross-browser + mobile matrix and axe on every page; (4) budgets re-recorded (Lighthouse, sizes); (5) docs rewritten for the film site (idea, technical, flow, testing); (6) owner real-device check (Android + iPhone: home film, phone player, /fly).
- **Review agents are blocked in auto mode:** the context-mode plugin hook rewrites every Agent prompt, so `phase-reviewer`/`security-breaker` cannot be approved. Owner must disable that hook or leave auto mode before any phase can be marked done.
- **Film prototype (source for F2):** `.superpowers/film/` (gitignored): `filmlib.py`, `act1_shallows.py`, `act2_moon.py`, `act3_heist.py`, `assemble.sh`, `page_data.py`, `film-scroll.html`, `outline-test.cjs`; frames in `act1..3/`, current encode `.superpowers/brainstorm/5057-1796977516/content/film.mp4.jpg` (34 MB, 97 s). Re-export camera data without rendering: `blender -b --python actN_*.py -- actN meta` (~45 s/act).
- **Owner items unchanged:** commit (after `/quiz`) and push; CI run; Cloudflare Pages + DNS; one real form submission; real-device checks; approve Avyakt case study (its text must be rewritten for the film site).

## Direction change in exploration (2026-12-11) — read first
The owner rejected the current home's look ("3D as a background artifact is gimmicky"). Exploring, not yet a design doc:
- **Agreed so far:** one cinematic first-person journey through three art-directed worlds, built from real CC0 Poly Haven models; placement is art-directed but rankings/lab numbers stay real. Order: Act 1 Builds = monuments in the shallows at dusk (DEEPSIGHT, Jal Drishti…), Act 2 Agents = lunar outpost (Karigar, White-Box Composer, GallaSaathi), Act 3 Security = night-city heist (Anchor, Crescendo, HORIZON + poison lab), ending rooftop at dawn. Each project shows on a diegetic screen (sonar panel / CRT / CCTV) the camera pushes into. Owner will supply screen captures later.
- **Delivery:** try B (website scroll scrubs pre-rendered footage of the world, "Fly it yourself" opens live 3D); fall back to A (live world as the front door) if B doesn't look good.
- **Spike so far:** `.superpowers/film/shot01_monument.py` (Blender 5.3 headless, EEVEE) renders shot 01 (whale monument + DEEPSIGHT sonar screen push-in, 8 s). Scroll test page in `.superpowers/brainstorm/…/content/shot01-scroll.html`. Video scrub: 1.5 MB per 8 s at 720p (frames would be 7.9 MB). `.superpowers/` is gitignored, throwaway.
- **Owner feedback on shot 01 (2026-12-11):** scroll and camerawork great; render too hazy; no full-screen push-in — pass each project's screen in a close-up, then move on; several projects per world; each world its own vibe.
- **Now:** three acts scripted (`.superpowers/film/act1_shallows.py`, `act2_moon.py`, `act3_heist.py`, shared `filmlib.py`). They render in sequence at low priority via `render_all.cmd` (logs `render_act*.log`; `render_done.txt` when finished; finished frames are skipped on restart). Then `assemble.sh` joins the acts with dissolves into `film.mp4.jpg` (about 70 s) and publishes `film-scroll.html` to the companion (port and key in `.superpowers/brainstorm/5057-1796977516/state/server-info`; restarted 2026-12-11 on 54002). Captions use the case-study one-liners; Jal Drishti and "Project 3" are placeholders. The screens show placeholder UI until the owner sends captures.
- **First full render (2026-12-11 18:08):** all three acts rendered and assembled; `film.mp4.jpg` is 23 MB / 70 s. Self-review of the frames: Act 1 reads well; Act 2 is too dark and its CRT text is too small; Act 3 has blown-out white window slabs and the final "defence holds" shot washes to grey fog (calm light scattering in the haze volume). Fix these before the owner judges B vs A. Companion restarted at the owner's request; owner is reviewing this first cut.
- **Second cut (started 2026-12-11 18:27, ETA ~23:15):** owner liked the look and feel of the first cut. Changes asked: a held, near-frontal close-up on every screen (not full screen); Act I gets three different artifacts (owner picked 'three kinds': half-sunk `dutch_ship_medium` wreck for DEEPSIGHT, `ocean_buoy` for Jal Drishti, bronze whale for Project 3); screens and artifacts clickable to open the project's write-up; a title screen with the name and a 'Get started' arrow that fades as you scroll; camera better synchronised with the scroll. Built: `filmlib.station_keys` (pass, then focus beat, same grid in every act; acts are 714/714/764 frames), `filmlib.export_meta` (per-act `meta.json`: beats plus 2D boxes of each screen and artifact), `page_data.py` (joins the meta onto the film clock and pulls write-ups from `content/projects/*.md`; DEEPSIGHT, Jal Drishti and Project 3 have none, so the drawer says it is coming), a new `film-scroll.html` (title screen, weighted scroll so the close-ups take longer to scroll past, soft snap onto each close-up, brief card beside the screen, hotspots, write-up drawer). Also fixed: Act II brighter with larger CRT text; Act III window emission lowered (white slabs) and the finale light kept out of the haze (grey fog). The first cut's frames are kept in `.superpowers/film/cut1/`. When `render_done.txt` appears: `bash assemble.sh`, then check the page with Playwright.
- **Résumé in the film (owner decided 2026-12-11):** end credits. Act III now ends with a 150-frame crane up from the gate into a dawn sky (914 frames), and the credits roll over it, driven by the scroll. Content comes only from `resume/` (experience, the film's projects, awards, certifications, education, asset credits); no phone or email. 'Download résumé' and 'Work with me' sit in the top-right letterbox for the whole film and glide to the centre once the credits end. Also in this cut: Act III windows no longer act as mirrors, and the rooftops have no window stripes. Render started 18:27; it stopped at 19:26 (Act I frame 334, window interrupted) and was resumed at 19:28 at low priority; expected done about 22:15.
- **Second cut done (2026-12-12 02:20):** film 34 MB / 97 s (too heavy for the live site as is; part of the B-vs-A call). Page checked in Playwright at 1440x810: title screen, brief card and hotspots on all 9 projects, Anchor write-up drawer, credits (now clipped to the picture band), actions move to the centre at the end; no console errors. Known: at 2.39:1 the screen close-ups fill nearly the whole picture band (the camera framing was set on 16:9 test frames); fix by loosening the letterbox or re-rendering the focus beats wider. The render paused for long stretches overnight because the PC slept. Preview restarted on port 53009 at the owner's request (key in `state/server-info`).
- **Owner approved the film flow (2026-12-12):** delivery B is the front door. Still a prototype in `.superpowers/film/` (gitignored), not in `src/`.
- **Screen outline fixed (2026-12-12):** meta re-exported per frame with screen corners (`blender -b --python actN_*.py -- actN meta`, no render), page draws an SVG polygon synced to the drawn frame. Test: `node .superpowers/film/outline-test.cjs <repo> <content dir> <shots dir>` (0 blinks, 0 px drift on all 9 screens). See decisions.md 2026-12-12.
- **Film left before publishing:** design doc and plan for porting it into `src/` (replaces Phase 7's home; Phase 8 "Fly it yourself" links to `/space`); film weight 34 MB (target a few MB: lower bitrate/resolution, per-act lazy load, poster for mobile and reduced motion); `film-data.json` 487 KB; brief card overlaps the close-up screens (focus framing too tight at 2.39:1); real captures for the 9 screens; write-ups or real names for DEEPSIGHT, Jal Drishti, "Project 3"; real targets for "Download résumé", "Work with me", "Fly it yourself", "All work" (now `#`); keyboard/no-JS/mobile path; then the same reviews as every phase.
- **Gate check 2026-12-12:** `npm run check` clean; `npm run lint` clean after adding `.superpowers/` (gitignored scratch) to ESLint ignores; `npm test` failed 1 of 373 once, then passed 373/373 in 9 reruns. Flaky test not identified yet: if it recurs, save the vitest output and find it before calling the gate green.
- **Next (older plan):** owner verdict on shot 01 → lock the look on Act 3 (heist) → full three-act flight → B-vs-A test → design doc → plan. No site code changes until the design doc is approved.

## Where we are
- **Phase 0 (Content):** in progress. The 6 flagship case studies are approved (`draft: false`, owner 2026-12-10). Crescendo publishes only the measured undefended baseline. GallaSaathi is credited as solo. The short case studies for the featured projects have not started.
- **Phase 1 (Foundation):** local gate green. Waiting on two owner actions: the first GitHub CI run after a push, and the Cloudflare Pages live-header check.
- **Phase 2 (Directory, home, prompt bar, Work with me):** built and locally green.
  - Full gate: lint, typecheck, vitest, Playwright e2e under the real CSP, pytest.
  - Design reviews:
    - hallmark sloplint: 0 FAIL on every route, with waivers recorded in the `global.css` stamp;
    - impeccable critique: 28/40, top issues fixed;
    - impeccable audit: 18/20, all P1/P2 issues fixed;
    - Lighthouse (current build): desktop 100/100/100, mobile 99/100/100, mobile LCP 1.5 s, CLS 0.
  - `phase-reviewer`: 6 gaps found and fixed (CI form key, CI branch `master`, concurrent e2e artefacts, keyboard test strength, Lighthouse tick, Phase 0 wording).
  - `security-breaker`: 0 critical/high. Fixed: form inert without JS, test-server crash, invisible-character input. Accepted: build-time npm advisories, client-side spam checks (`docs/security/phase-2.md`).
  - Still open: one real form submission by the owner.

- **Phase 3 (Offline ML pipeline):** built and locally green on 39 records from the six approved case studies.
  - Pinned model; `public/data/*.json` written (to be committed with the rest of the scaffold).
  - Byte-identical rebuild verified with the real model.
  - Both steering axes pass validation but are labelled experimental (small n).
  - `phase-reviewer`: PASS on every gate item; its weak-test and doc findings are fixed.
  - Rerun `ml/build_index.py` whenever `content/projects` changes; the tests enforce this. Then rerun `ml/parity_fixture.py` (Phase 4 parity fixture; pytest enforces it).

- **Phase 10 (User simulation and launch):** 1,000-user browser simulation harness in `sim/` (see `docs/user-sim-report.md`). Left: Avyakt's own case study (owner approval), 2–3 real reviewers, full-project `security-breaker`.

- **Phase 9 (Hardening):** built and green; budgets met and recorded (`testing.md` "Budget record"); axe clean on every page; Chromium, Firefox, WebKit smoke passes. Left (manual): Android/iOS devices, screen-reader pass.

- **Phase 8 (Your turn, sharing, polish):** flight, Share, Replay, `share`/`tour` commands built and green; owner picked Instrument Sans + JetBrains Mono (applied). Left: owner sign-off on type and motion (manual).

- **Phase 7 (Autopilot story):** home rebuilt 2026-12-11 after owner feedback to match storyboard v3 (framed stage, one caption at a time, timeline HUD); built and locally green on `/`. 13 legs, 92 s to Your turn (timed Playwright run passes). Story frame probe: max 48.6 ms, 0 frames > 50 ms. hallmark on `/`: 0 FAIL. Other e2e tests run with reduced motion by default so the autoscroll cannot move elements under them.

- **Phase 6 (Security lab):** built and locally green. Measured (3 lab queries, k = 5, pad centred): poison reached the top 5 in 3 of 3 queries (0 clean, 0 defended); contaminated share 0.33 poisoned; recall 1.00 clean, 0.89 poisoned, 0.78 defended (retention 78%); false rejection 2.5% (the unverified probe write-up). security-breaker pending (batch).

- **Phase 5 (Space sandbox):** built and locally green at `/space` (nav link "Map"). 3D scene (three + R3F, lazy 242 KB gz chunk; initial page JS 9 KB gz), DOM controls, Why-this drawer, 2D map on phones, Directory fallback. Frame probe: max 7.1 ms. hallmark sloplint on `/space`: 0 FAIL, 0 REFLEX.

- **Phase 4 (Browser engine and state):** built and locally green; `phase-reviewer` pending.
  - `src/engine/semantic`: ranking, steering, projection, validation, loader. `src/state`: `SpaceState`, reducer, URL codec.
  - Parity: TS matches Python on every preset, every record's projection and 162 steered cases.
  - Not used by any page yet; Phase 5 mounts it.

## Pending owner
- Commit (after `/quiz`) and push; check the Actions run (CI now installs Chromium, Firefox and WebKit).
- Sign off on type and motion (testing.md "Your manual checks" 2), and check on a real Android phone and iPhone (check 3).
- Approve or edit Avyakt's own case study (Phase 10), and find 2–3 real reviewers.
- Connect Cloudflare Pages (build `npm run build`, output `dist`, env `PUBLIC_WEB3FORMS_KEY`), point name.com's nameservers to Cloudflare, then run the live header check.

## Review batch (owner chose 2026-12-11)
Sub-agents cannot run under auto mode while the context-mode plugin hook rewrites Agent prompts. Every phase from 4 to 10 is built and locally green but has no `phase-reviewer` PASS yet, and the 🔒 phases (6, 9, full project) have no `security-breaker` run. To clear it: disable that hook or leave auto mode, then run `phase-reviewer` for Phases 4–10 in order and `security-breaker` for Phase 6 and the full project; fix findings; only then mark phases done.

## Next step
- The review batch above, then the owner items.
- Phase 0 leftover: short case studies for the featured projects (rebuild `ml/build_index.py` and `ml/parity_fixture.py` after).

## Repo state
- Remote `origin` = `github.com/haragam22/portfolio`. The last owner commit is `693f9ba added docs`. Everything since is uncommitted but staged (`git add -A`, build-all never commits): Phases 1–10 code, `content/`, `public/data/` (9 artifacts), `tests/fixtures/parity.json`, `sim/`, doc updates; `.gitattributes` pins LF so the artifact hashes survive a Windows checkout.
- `.env` holds the Web3Forms key and is git-ignored (verified with `git check-ignore`).
