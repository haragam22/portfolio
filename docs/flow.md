# Flow

**Updated:** 2026-12-12 (film site, Phase F1). Design: `docs/superpowers/specs/2026-12-12-film-site-design.md`. The film itself arrives in F3, `/fly`'s live worlds in F4.

## Entry points

| Entry | What loads | State |
|---|---|---|
| `/` | `src/pages/index.astro` in `src/layouts/Base.astro` (Nav, Footer): title (name, headline), `components/film/Acts.astro` (three acts, nine projects from `lib/film.ts` `resolveActs()`; write-up link only when `content/projects/<id>.md` exists, else "Write-up coming"), `Credits.astro` (`lib/credits.ts`), `Actions.astro`, prompt bar. Server-rendered; complete without JS | **built (F1 skeleton; film in F3)** |
| `/fly` | `src/pages/fly.astro`: heading, note, `Acts` as stills list | **placeholder (live worlds in F4)** |
| `/space` | `public/_redirects` → 301 to `/fly` (query kept) | **redirect** |
| `/work` | `src/pages/work/index.astro`: every project (write-ups from `content/projects/*.md` plus `src/data/directory.ts`), grouped by `src/data/tiers.ts` into Flagship / Research / Archive. Without JS all are listed; `src/features/directory/mount.ts` filters in place (side, domain, search) and mirrors the query in `?side=&domain=&q=` (allowlisted by `readQuery`) | **built** |
| `/work/<id>` | `src/pages/work/[id].astro`: prerendered case study from the `projects` content collection (`src/content.config.ts`, schema `src/lib/projectSchema.ts`) | **built** |
| `/about` | `src/pages/about.astro`: experience, education, hackathons, certifications, stack (résumé facts only) | **built** |
| `/work-with-me` | `src/pages/work-with-me.astro` + `src/features/hire/{validate,submit,mount}.ts`: validate → honeypot and ≥3 s fill check → `POST` JSON to `https://api.web3forms.com/submit` with `PUBLIC_WEB3FORMS_KEY` → "sent" only on `success: true` | **built** |
| `/resume-mlsec.pdf` (nav button, prompt default), `/resume-genai.pdf` (About, footer, `resume genai`) | Copied from `resume/` into `public/` (copy again when the résumé changes) | **built** |
| `/sitemap.xml`, `/robots.txt`, `/og.png`, `/favicon.svg`, `/404` | `src/pages/sitemap.xml.ts` (lists `/fly`, not `/space`); `public/`; `og.png` is rendered by `node scripts/og.mjs` after a build | **built** |
| Prompt bar (on `/`) | `src/components/PromptBar.astro` → `features/prompt/parse.ts` (allowlist: help, whoami, work, open, resume, contact, hire, search, clear) → `run.ts` (navigate to a fixed internal route, print, or clear) → `mount.ts` (textContent only) | **built** |

## Build and deploy

1. `astro build` (config `astro.config.ts`) renders `src/pages/**` into static HTML in `dist/`. On Cloudflare (Pages `CF_PAGES=1`, Workers Builds `WORKERS_CI=1`) the build fails if `PUBLIC_WEB3FORMS_KEY` is empty (`src/lib/env.ts`). Page scripts are bundled into external `/_astro/*.js` files (no inline scripts, so CSP `script-src 'self'` holds). Styles come from `src/styles/global.css`, which declares the self-hosted film serif (`src/styles/fonts/domitian-*.woff2`, roman preloaded by `Base.astro`), imports JetBrains Mono (`@fontsource`) and `tokens.css`.
2. `public/` is copied as-is into `dist/`. That includes `_headers` (CSP and security headers), `_redirects` (`/space` → `/fly`, 301), which Cloudflare applies (Workers static assets, as on Pages), and `robots.txt`. After the build, the `drop-unshipped-data` integration in `astro.config.ts` deletes `dist/data/` (the dots' ML artifacts are not shipped).
3. CI (`.github/workflows/ci.yml`) runs on every push to `main` or `master` (the local branch is `master`) and on every PR:
   - **web job:** lint → typecheck → unit → build → e2e → `npm audit --audit-level=high`.
   - **ml job:** pytest on Python 3.12.
4. Render (owner's host from 2026-12-13): the Blueprint `render.yaml` (generated from `public/_headers` + `public/_redirects` by `node scripts/render-yaml.ts`) builds `npm ci && npm run build` on push and serves `dist/` with the same headers and 301s. Until DNS moves, Cloudflare Workers Builds also (`npm run build`), then `npx wrangler deploy` reads `wrangler.jsonc` and serves `dist/` as static assets (unknown paths → `404.html`).

## Home film (F3; browser)

1. `src/pages/index.astro` renders the stills version (title over the Act I poster, three acts with opener and project stills, credits with special thanks and journey photos, actions, prompt bar) plus `<FilmStage>`, `<Writeups>` (one `<template>` per project, built from `content/projects/*.md`) and `<Drawer>`.
2. `src/features/film/mount.ts` runs only if motion is allowed and the window is ≥ 900 px with a fine pointer (`canFilm`); otherwise `html[data-film=off]` and the stills stay.
3. Film on: Act I is fetched whole into a `blob:` URL (falls back to the plain URL if the engine cannot play the blob; drops to stills if Act I cannot play at all); Acts II–III and their tracks load into memory as soon as Act I has a frame (or at the first scroll, if sooner). On a first visit (no `avyakt-sound` in localStorage) the sound question (`gate.ts`, `<SoundGate>`) opens at once and all three acts start downloading behind it with byte progress (`preload.ts`). The ambient glow behind a pushed-in frame is a 32×14 canvas scaled up, dimmed in the canvas, with no CSS filter (2026-12-13). The track height comes from the scroll table (`table.ts`). Until an act has a decoded frame, the stage shows the current project's still (or the act poster), its card from the clock, and "Loading Act …" (`[data-film-wait]`, `[data-film-loading]`).
4. Each frame: scroll → film time (`timeAt`) → eased head (`smooth.ts`) → act and local time (`clock.ts`) → whole-frame seek on that act's video. The last *seeked* time drives the outline, hotspots (`track.ts` samples `tracks-act<n>.json`), the push-in (`beats.ts`, `layout.ts frameRect`), the blurred backdrop canvas and the brief card (`placeCard`). Captions and progress follow the head.
5. Hotspots and "Read the write-up" are links to `/work/<id>` (buttons for unwritten projects); a plain click opens the drawer (`drawer.ts`), which clones the project's template; the film freezes and the page holds its scroll while it is open; Esc returns focus.
6. Past the end of the track the picture fades out and the credits and actions scroll on black.

## Film score (browser)

`mountSound()` (`src/features/film/soundSwitch.ts`) is called by `mountFilm()` (overlay switch, bottom-right) and `mountPhone()` (button in the player controls). The switch reads "Music" (off, default) or "Mute". Nothing happens until the visitor presses it: then `createScore()` (`sound.ts`) makes the `AudioContext`, fetches `/audio/<scene>.flac` for the current scene, decodes and loops it, and preloads the rest. The film's frame loop calls the scene (title screen → `opening`, act n → `act<n>`, credits → `closing`); the phone's `show(n)` calls `act<n>`. A change starts the new cue 0.18 s later, fades the old out and plays `transition.flac` once. The drawer's `open` attribute and `visibilitychange` hush it (hidden tabs also suspend the context). State: `html[data-sound]` = off | on | hushed; choice kept in `localStorage['avyakt-sound']`; a remembered "on" starts at the first real gesture. A radio card (`[data-now-playing]`) names the cue and "Score by SonicScript" for 5 s.

Source: the owner's `Avyakt_Adaptive_Score_V3.zip` (WAV → FLAC with ffmpeg, `-compression_level 8`).

## Phone film (F3b; browser)

`mountPhone()` (`src/features/film/phone.ts`) runs after `mountFilm()` when motion is allowed and the wide-screen film is not (`canFilm()` false): `html[data-film=phone]` and the "View in 3D" button under the title shows; the stills stay (2026-12-13). The button opens `<PhonePlayer>`'s `<dialog data-phone>` full screen (`showModal`, `html[data-phone-3d]` locks the page, one history entry so Back closes it; closing pauses the video, hushes the music and refocuses the button). Opening downloads all three phone acts whole (`blob:`, `preload.ts`; streaming fallback) and, the first time, asks the sound question over the player. A step while the act has no metadata yet sets `data-loading`/"Loading the film…" and ignores further steps until it arrives. At the end stop, Roll the credits closes the mode and, once the history step back has settled, puts the credits heading (the name) at the top and focuses it. `chapters.ts` lists the stops (act openings, nine holds, end); Next/swipe asks `planMove` for the legs (rest of this act, whole acts between, then the target) and plays them, pausing on arrival; Previous and the chapter list cut. Acts stream from `/film/phone/act<n>.mp4` (no blob), the next act preloads at an act's last stop. A failed Act I drops to the stills.

## /fly (F4; browser)

`src/pages/fly.astro` renders the picker (sizes summed from `public/fly/act<n>/` at build), the stage, the stills, `<Writeups>` and `<Drawer>`. `mountFly()` (`src/features/fly/mount.ts`, no three.js) checks WebGL 2; on a pick it imports `world.ts` (the lazy three.js chunk), which fetches `scene.json`, `world.glb`, `sky.hdr`, `sky.webp` and the screen images, and builds the scene (HDRI lighting, sun, mirror water, fog, a textured quad per screen). The frame loop steps `controls.ts` (keys, stick, drag or pointer lock) or a glide to the next hold, picks the screen under the pointer, and renders. Enter or a click opens the drawer; Back to the worlds disposes everything.

## /fly build (F4; offline, owner PC)

`film/export_worlds.cmd` (or `blender -b --python film/export_world.py -- <act> film/fly/act<n>`) builds each act with its own script, strips the camera, text, haze and ocean, turns the film's world-space box-projected materials into UV-mapped ones (`film/uvbox.py`: Act III brick, asphalt, lit windows), bakes Cycles lighting into textures for unshared objects glTF cannot carry (Act II procedural, Act III untextured; GPU via oneAPI when present), renders a world panorama when there is no HDRI, and writes `film/fly/act<n>/` (git-ignored). `python film/fly_assets.py [acts]` simplifies, quantises and WebP-compresses the GLB with `@gltf-transform/cli`, rectifies each screen from the film frame at its hold, and writes `public/fly/act<n>/`.

## Film build (F2; offline, owner PC)

0. Screens: one capture per project in `film/assets/screens/<id>-screen.png` (git-ignored); `filmlib.screen_mat` puts it on the screen face as an emissive texture.
1. Blender renders each act (`film/act*_*.py` via `film/render_all.cmd`) into `film/act<n>/f*.png` (not in git) and, with `meta`, writes `film/act<n>/meta.json` (beats in frames; per-frame screen quads and boxes in full-frame fractions).
2. `python film/page_data.py` → `src/data/film.json` (clock; imported by pages at build time) and `public/film/tracks-act<n>.json` (band fractions; fetched by the page per act).
3. `python film/encode.py` → `public/film/act<n>.mp4`, `posters/`, `stills/` (copied to `dist/film/` by `astro build`). Preview path without a render: `python film/patch_screens.py` (real captures pasted onto `film/act<n>/` frames via `meta.json` quads → `film/patched/act<n>/`), then `python film/encode.py --src film/patched` (current state, 2026-12-13).
4. `npm run test:ml` runs `film/tests` (including `page_data.py --check`); `tests/unit/filmData.test.ts` checks the files the data points at.

## Styles

`src/styles/tokens.css` is the only place colours and motion values are defined (film palette: stage, ink, dim, amber accent). A test enforces this and the contrast pairs. Components use `var(--token)`.

## Kept in the repo, not shipped

`src/engine/`, `src/state/`, `src/features/space/` (3D map, lab panel), `src/features/flight/`, `src/features/story/{progress,controller}.ts` (imported by the kept 3D map), `src/lib/buildSpace.ts`, `ml/` and `public/data/` (source only). Their unit and pytest tests still run. `tests/unit/shipped.test.ts` fails if any page, layout or component imports them. Backlog: the dots return later (`implementation.md`).

Build-time data (Phase 3, built): `content/projects/*.md` + `content/axes.yaml` + `content/queries.yaml` → `ml/build_index.py` (ML venv, pinned model) → schema and cross-file checks → `public/data/{manifest,records,embeddings,projection,steering,queries,evaluation}.json` (checked in with the repo; untracked until the owner's first commit of this work). `astro build` copies them to `dist/data/` and then deletes them (not shipped on the film site). `ml/parity_fixture.py` then writes `tests/fixtures/parity.json` (Python reference rankings and points for the browser parity tests). In the browser (Phase 4, built; mounted in Phase 5), `loadSpace()` in `src/engine/semantic/load.ts` fetches `/data/manifest.json` and five fixed files, checks each SHA-256 against the manifest, validates them (`validate.ts`) and returns `SpaceData`, or `{ ok: false, fallback: '/work' }` on any failure. `src/state` decodes the URL (`?q&steer&lab&sel#leg-`) into `SpaceState`; every control dispatches actions to `createReducer(ctx)`; `encodeUrl` writes the state back. Rankings come from `steer()` + `rankParents()`; points from `projectPoint()`. If `content/projects` changes, `ml/tests` fails until the build is rerun (corpus hash).
## Recruitment and score lifecycle — December 2026

The home title and chapter rail link to the flagship heading; the sound question links to `/work`. That link (`data-leave-film`) aborts the act downloads through `stopOnLeave`; `pageshow` starts them again. "Experience the film" (`data-enter-film`) scrolls into Act I on desktop, opens the player on phones, and is a plain anchor to the stills otherwise.

`Nav.astro` is sticky on every page but `/` and `/fly`. Its résumé selector is a native `<details>`; `features/nav/mount.ts` adds Escape, focus-out and outside-click closing. `/work-with-me` opens with the recruitment section (links only) and keeps the freelance form below.

`/work` renders the flagship tier with `FlagshipFeature.astro`; that and `work/[id].astro` share `ProjectEvidence.astro` (numbers in `src/data/evidence.ts`, files in `public/evidence/`). Articles come from `src/lib/writing.ts` (About, credits).

Site address: `siteUrl()` in `src/lib/env.ts` (`SITE_URL`, else `RENDER_EXTERNAL_URL`, else `https://haragam.me`) feeds canonical links, previews, `sitemap.xml` and `robots.txt` (`src/pages/robots.txt.ts`).

Project markdown supplies the directory, film summaries, Fly stills and case-study pages. Regenerate the legacy semantic artifacts and parity fixture after changing those records. The desktop film derives chapter state from its displayed frame or fallback still. An inactive write-up card becomes inert during its visual fade. Both desktop and phone select cues through the shared score. On permanent navigation the controller aborts pending requests and closes the context. A page retained for back/forward navigation instead suspends and restores its score.
