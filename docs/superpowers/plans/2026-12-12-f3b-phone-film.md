# F3b — Phone film (4:3 chapter player) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On phones and other narrow or touch screens (motion allowed), the home plays the same film as a chapter player: a 4:3 picture at the top, the project card below, and Next/Previous (buttons or swipe) that play forward to the next project's hold and stop there.

**Architecture:** `film/encode.py --phone` writes `public/film/phone/act<n>.mp4` (centre 960×720 crop of the full render, 640×480, ≤ 3 MB) and 4:3 posters. A pure chapter model (`src/features/film/chapters.ts`) lists the stops (each act opener, the nine holds, the end) and says, for a move, which act videos play to which local time. `src/features/film/phone.ts` mounts the player (`<PhonePlayer>` markup) when `canFilm()` is false, motion is allowed and the stills page is present; the drawer (already full-width on phones) is the write-up sheet.

**Tech Stack:** Astro 7, TypeScript, Vitest, Playwright (Pixel 7 and iPhone 13 emulation in Chromium).

**Spec:** `docs/superpowers/specs/2026-12-12-film-site-design.md` §5.7 (approach A as decided by the owner 2026-12-12: 4:3, not 9:16 — the 9:16 proof cut every screen's title; proofs in `.superpowers/sdd/f3b-proofs/`).

## Global Constraints

- Played, not scrubbed: the page never seeks per scroll on phones; vertical page scroll stays the browser's.
- ≤ 3 MB per phone act; posters ≤ 60 KB; CSP unchanged (blob: already allowed for media; phone acts stream from their URL).
- Card below the picture, never over it; tap targets ≥ 44 px; no horizontal overflow at 360–414 px.
- Reduced motion or no JS → the stills page (unchanged). Desktop (≥ 900 px, fine pointer) → the F3 film (unchanged).
- Git: stage only.

## Review Focus

- Next pressed while a move is still playing → the move retargets to the following stop; no two videos play at once (unit `planMove`; e2e double tap).
- Next across an act boundary → the current act plays to its end, the next act starts at 0 and plays to its first hold (unit; e2e Next from GallaSaathi's predecessor is not needed: chapter list jump then Next across Act I → II).
- A phone act fails to load → the player hides and the stills page stays, no errors (e2e route 404).
- Rotating to landscape → no overflow, picture fits within 70svh (responsive e2e at 844×390).
- The sheet opened from the card → full viewport width; Esc/Close returns focus to the card's button (e2e).

---

### Task 1: Phone encode

**Files:** `film/encode.py` (`phone_args(act, crf, out)`, `PHONE_CRF_BY_ACT`, `--phone`), `film/tests/test_encode.py`, `tests/unit/filmData.test.ts`.
- [ ] Tests first: `phone_args` crops `crop=960:720:160:0`, scales to 640×480, GOP 48, faststart, no audio; `filmData` checks `public/film/phone/act{1,2,3}.mp4` ≤ 3 MiB and `public/film/phone/act<n>-poster.webp` exist. → FAIL.
- [ ] Implement, encode, tune CRF per act to ≤ 3 MB. → PASS. Stage.

### Task 2: Chapter model

**Files:** `src/features/film/chapters.ts`, `tests/unit/chapters.test.ts`.
**Produces:** `Stop = { id: string; act: number; local: number; kind: 'opener' | 'hold' | 'end' }`; `buildStops(film): Stop[]` (act n opener at its opener frame time, each beat's hold middle, end = last act's end); `planMove(from: {act, local}, to: Stop): Leg[]` with `Leg = { act: number; from: number; to: number }` (forward: same act → one leg; later act → rest of current act, then whole acts between, then 0 → target; backward → one jump leg `from === to`).
- [ ] Tests first (stops in order and count 3 + 9 + 1; forward same act; forward across one and two acts; backward is a jump). → FAIL → implement → PASS. Stage.

### Task 3: Player

**Files:** `src/components/film/PhonePlayer.astro`, `src/features/film/phone.ts`, `src/pages/index.astro`, `tests/e2e/phone.spec.ts`.
- [ ] Tests first (Pixel 7 and iPhone 13 emulation, motion on): `html[data-film=phone]`; one 4:3 picture whose width is the viewport less gutters; card below it shows "Act I"; Next plays (video not paused) and then holds on DEEPSIGHT (paused, card title DEEPSIGHT); the chapter list jumps to Anchor (card Anchor, paused); swipe left → next stop; Previous → back one stop; Read the write-up → sheet as wide as the viewport, Esc returns focus; tap the picture at a hold → sheet; act 404 → stills, no errors; reduced motion → stills, no video; no horizontal overflow at 360×740 and 844×390. → FAIL.
- [ ] Implement. → PASS. Stage.

### Task 4: Gate and docs

- [ ] `npm run test:all` exit 0; frame times while playing in Pixel emulation (no frame > 50 ms, recorded); Lighthouse mobile on `/`; proof sheet of the 4:3 frames for the owner; docs (decisions, flow, testing, implementation F3b, STATUS). Stage.
