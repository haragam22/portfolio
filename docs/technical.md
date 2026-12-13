# Avyakt — Technical design

**Updated:** 2026-12-13 (rewritten for the film site). Product: `idea.md`. Design: `docs/superpowers/specs/2026-12-12-film-site-design.md`. Data and control flow: `flow.md`. Tests: `testing.md`. The dots-era design (embeddings, steering, lab) is in `docs/archive/technical-dots.md`; its code is kept in the repo and not shipped.

## 1. Constraints

- **Static.** No backend, database or server functions. The one third-party runtime call is the Work with me form to Web3Forms.
- **Hosting:** Cloudflare Pages: 25 MiB per file, 20,000 files. The build is about 51 MB in 117 files; the largest file is Act II's film (8.6 MB).
- **CSP** (`public/_headers`, pinned by `tests/unit/headers.test.ts`): `default-src 'self'; script-src 'self'`; `img-src 'self' data: blob:`, `media-src 'self' blob:`, `connect-src 'self' blob: https://api.web3forms.com` (blob: for the film's in-memory acts and three.js glTF textures; never for scripts, workers, styles or fonts). No WebAssembly, so no meshopt/Draco/KTX2 decoders.
- **Progressive enhancement:** every page is complete HTML without JavaScript; the film, the phone player and `/fly` enhance it.
- **Content truth:** claims only from `content/` and `resume/`.

## 2. Architecture

```text
OFFLINE (owner PC: Blender 5.3, Python, ffmpeg)          STATIC SITE (Astro 7, TypeScript)

film/act{1,2,3}_*.py ── render ──> film/act<n>/f*.png     src/pages/index.astro ── stills HTML (no-JS, reduced motion)
film/page_data.py ──> src/data/film.json (build-time)       ├─ mountFilm()  desktop scroll film (src/features/film/mount.ts)
film/encode.py ──> public/film/act<n>.mp4, posters,         └─ mountPhone() 4:3 chapter player (src/features/film/phone.ts)
                   public/film/phone/act<n>.mp4, stills   src/pages/fly.astro ── picker + stills
film/export_world.py (Blender) ──> film/fly/act<n>/          └─ mountFly() ── lazy import ── world.ts (three.js)
film/fly_assets.py (gltf-transform, PIL) ──> public/fly/  src/pages/work, work/[id], about, work-with-me, 404
content/projects/*.md ──> write-up pages and drawer templates (build-time HTML)
```

### Module boundaries

| Module | Owns |
|---|---|
| `src/features/film/` | Desktop film: scroll↔time table, act loading (Act I first, II–III on first scroll), seeking, track sampling for outlines and cards, chapter links, drawer (`drawer.ts`), phone chapters (`chapters.ts`, `phone.ts`) |
| `src/features/fly/` | `controls.ts` (pure flight maths), `world.ts` (three.js scene, the only module importing three), `mount.ts` (UI, input, frame probe; no three import) |
| `src/features/prompt/` | The home's command bar (`help`, `open <project>`, `search <words>`): an allowlisted parser; input is data, never executed or rendered as HTML |
| `src/features/hire/` | Work with me validation and submit |
| `src/lib/` | Build-time data: film beats, credits, projects, link rules |
| `src/components/` | Shell, nav, footer, film sections, write-up templates, phone player |
| `film/` | Film and world pipelines (Python + Blender); `uvbox.py` and `fly_assets.py` maths are unit-tested |
| `src/engine`, `src/state`, `ml/`, `src/features/space` | Dots-era code, not imported by any page; their tests still run |

## 3. Film (home)

- **Encoding (desktop):** one H.264 MP4 per act, GOP 2 for scrubbing, the letterbox band only (bars are CSS). Act durations 29.75 / 29.75 / 38.08 s. Act I loads into memory (blob) right after first paint; Acts II–III on the first scroll or chapter click. A failed blob load falls back to the file URL.
- **First paint:** the Act I poster sits exactly where the video will play, so turning the film on moves nothing (CLS 0).
- **Scroll mapping:** page scroll → film time per act; seeks are skipped when the target is the same frame. Each project beat holds still; the card and the screen outline come from tracked screen corners per frame (`film.json`).
- **Phones (F3b):** centre 4:3 crop at 640×480, GOP 48, ≤ 3 MB per act. Played, not scrubbed: Next/swipe plays to the next stop; Previous and the chapter list cut. Shown when motion is allowed and the desktop film is not (`canPhone()`).
- **Fallback:** reduced motion and no JS keep the stills list; a missing Act I drops to the stills without errors.

## 4. Fly it yourself (`/fly`)

- **Export (`film/export_world.py`, Blender, ~3–15 min per act):** builds the act from its film script, strips camera, text, haze and the animated ocean (replaced by a flat `Water` plane), converts the film's world-space box-projected materials (Act III brick, asphalt) to UV-mapped ones with an emissive window texture, bakes Cycles lighting into textures for unshared objects glTF cannot carry (GPU via oneAPI when present), turns area lights into spots, records camera poses at each project hold, screen corners, the sun and the sky (HDRI or a rendered panorama).
- **Packaging (`film/fly_assets.py`):** `gltf-transform optimize` (quantised meshes, WebP textures ≤ 1024 px, simplify), screen images rectified from the film frame at each hold, look data (water tint, fog, `envScale`, `lightScale`) into `scene.json`. Worlds: 6.3 / 5.1 / 8.1 MB.
- **Runtime:** three.js 0.187 in a lazy chunk. AgX tone mapping, HDRI environment, directional sun with shadows, `Reflector` mirror water, fog, a textured quad per screen lifted off its bezel. Shaders and textures are compiled before the world reports ready. Input: pointer lock or drag to look, WASD/arrows, Space/E and Shift/Q; touch stick and drag; N or Next project glides (reduced motion cuts) between holds; a click, tap or Enter opens the drawer. Every listener of a world dies with it (`AbortController`).
- **Gates:** WebGL 2 required; on touch, a 40-frame probe (median > 40 ms → stills and a note).

## 5. Work with me

`src/pages/work-with-me.astro` posts JSON to Web3Forms with `PUBLIC_WEB3FORMS_KEY` (in `.env`, never committed; the e2e build uses a fixed test key and every request is mocked). Client checks: required fields, email shape, 20–2,000 characters, a honeypot and a 3 s minimum fill time. "Sent" only on `success: true`.

## 6. Stack

Astro 7, TypeScript 6 (strict, `noUncheckedIndexedAccess`), three 0.187, ESLint + Prettier, Vitest 5, Playwright 1.65 (Chromium, Firefox, WebKit) with axe, pytest. Python 3.12+ for the pipelines; Blender 5.3; ffmpeg; `@gltf-transform/cli` 4.5; Pillow.

## 7. Web security

Static output, strict CSP (§1), HSTS, `nosniff`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, COOP same-origin, a minimal Permissions-Policy. No HTML sinks in page scripts (`innerHTML` and friends are not used); write-ups are build-time HTML from the repo's own Markdown. URL parameters on `/work` are whitelisted; unknown values fall back to defaults. The phone number never appears in page text. Reports: `docs/security/`.

## 8. Budgets

LCP ≤ 2.5 s (mobile), CLS ≤ 0.1, INP ≤ 200 ms, initial JS ≤ 200 KB gzipped, 60 FPS (no frame > 50 ms) while the film scrolls, in the phone player and in `/fly` on the reference laptop, every file < 25 MiB, phone acts ≤ 3 MB, keyboard-only operation, visible focus, reduced motion respected, WCAG 2.2 AA (axe on every page). Recorded results: `testing.md`.
