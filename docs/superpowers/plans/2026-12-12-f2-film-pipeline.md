# F2 — Film pipeline in the repo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The film's sources, encodes, posters, stills and data live in the repo (`film/`, `public/film/`, `src/data/film.json`), reproducible from the rendered frames, every file under Cloudflare's 25 MiB limit.

**Architecture:** Python scripts in `film/` (moved from `.superpowers/film/`) drive ffmpeg over the rendered PNGs (git-ignored) to write one band-cropped H.264 MP4 per act, WebP posters and stills, and the film data. Data is split: the small clock/beat file is imported at build time; the per-frame hotspot tracks are per-act JSON files under `public/film/`, fetched by the page (F3).

**Tech Stack:** Python 3.12 (stdlib only), ffmpeg/ffprobe (libx264, libwebp), Blender 5.3 (only for re-render / `meta` re-export), pytest, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-film-site-design.md` §3, §5.2, §7. Phase entry: `docs/implementation.md` → Phase F2.

## Global Constraints

- Every file < 25 MiB; target ≤ 4 MB per act MP4 at 1280×536 (the 2.39:1 band of the 1280×720 render: rows 92..627).
- H.264, yuv420p, `+faststart`, no audio, short GOP (start `-g 12`); grade as the prototype (`eq=contrast=1.05:saturation=1.0,vignette=angle=PI/5.5`).
- No dissolves baked in: the page crossfades acts (0.5 s, `XF`).
- Track coordinates are fractions of the band (x of 1280, y of 536), rounded to 3 decimals; times are act-local seconds, `(frame - 1) / 24`, rounded to 3 decimals.
- Rendered PNG frames are never committed (`film/act*/f*.png` in `.gitignore`).
- Git: stage only, never commit.

## Review Focus

- A hotspot near the band's top or bottom edge (y outside 0..1 after remapping) → kept as is (negative or > 1) so the page can still clip it; never clamped into a wrong position (pytest `test_band_remap_keeps_offscreen`).
- `page_data.py --check` on a machine without the rendered frames → still works (reads only `meta.json`) (pytest `test_check_needs_no_frames`).
- Re-running `encode.py` when outputs exist → overwrites deterministically, never appends or leaves partial files (`encode.py` writes to a temp name then renames; pytest `test_encode_writes_atomically` on the helper).
- A beat id in `meta.json` that is not in the film's cast → the check fails loudly (Vitest `filmData.test.ts` compares beat ids with `ACTS`).
- A missing still or poster for any of the nine projects → the data test fails (Vitest).

---

### Task 1: Move the film sources into `film/`

**Files:** Create `film/` with `filmlib.py`, `act1_shallows.py`, `act2_moon.py`, `act3_heist.py` (moved, unchanged except comments), `render_all.cmd` (paths relative to `%~dp0`), `act{1,2,3}/meta.json` (moved), `act{1,2,3}/f*.png` (moved, ignored); `.gitignore` (+ `film/act*/*.png`, `film/__pycache__/`, `film/cut*/`). Leave `.superpowers/film/` with only the prototype page and its test helper.

- [ ] Move with `mv` (same drive, no copy). Verify `ls film/act1/f*.png | wc -l` = 714, act2 714, act3 914, and `git check-ignore film/act1/f0001.png` prints the path.
- [ ] Stage `film/*.py film/render_all.cmd film/act*/meta.json .gitignore`.

### Task 2: `page_data.py` — film clock and tracks

**Files:** Create `film/page_data.py`; Create `film/tests/test_page_data.py`; Modify `scripts/run-ml-tests.mjs` (pytest over `ml/tests film/tests`); Create `src/data/film.json`, `public/film/tracks-act{1,2,3}.json`.

**Interfaces — produces:**
- `src/data/film.json`: `{ fps: 24, xf: 0.5, band: { w: 1280, h: 536, top: 92 }, acts: [{ n: 1|2|3, frames: number, duration: number, src: '/film/act1.mp4', poster: '/film/posters/act1', tracks: '/film/tracks-act1.json', beats: [{ id, pass: [t0, t1], focus: [t0, t1], still: '/film/stills/<id>' }] }] }` (times act-local seconds; image paths are stems, F3 adds `-1280.webp` / `-640.webp`).
- `public/film/tracks-act<n>.json`: `{ quads: { '<id>:screen': [[t, x1,y1, x2,y2, x3,y3, x4,y4], ...] }, boxes: { '<key>': [[t, x, y, w, h], ...] } }` in band fractions.
- Python: `band_y(y_frame: float) -> float`, `build(meta_by_act: list[dict]) -> tuple[dict, list[dict]]`, CLI `python film/page_data.py [--check]` (exit 1 and a diff summary when committed files differ).

- [ ] Tests first (`film/tests/test_page_data.py`): `band_y(92/720) == 0` and `band_y(628/720) == 1.0` (3 dp); `test_band_remap_keeps_offscreen` (`band_y(0) < 0`); times are `(f-1)/24` act-local; quads keep 8 coordinates; `build` on the committed metas gives 3 acts with beats `deepsight…horizon` in film order; `test_check_needs_no_frames` (runs `--check` with frames hidden via a temp copy of only the metas, exit 0); `--check` exits 1 after one track value is altered in a temp copy. Run `python -m pytest film/tests -q` → FAIL (module missing).
- [ ] Implement; write the outputs; run tests → PASS; `python film/page_data.py --check` → `identical`.
- [ ] Stage.

### Task 3: `encode.py` — per-act MP4, posters, stills

**Files:** Create `film/encode.py`, `film/tests/test_encode.py`; Create `public/film/act{1,2,3}.mp4`, `public/film/posters/act{n}-{1280,640}.webp`, `public/film/stills/<id>-{1280,640}.webp`.

**Interfaces — produces:** `ffmpeg_args(act: int, crf: int, gop: int) -> list[str]` (pure), `still_frame(beat) -> int` (middle of the focus range, rounded down), `atomic_write(target, produce)` (writes `target.tmp`, renames), CLI `python film/encode.py [--crf N] [--gop N] [--only posters|stills|video]`.

- [ ] Tests first: `ffmpeg_args(1, 26, 12)` contains `crop=1280:536:0:92`, the grade, `-g 12`, `-crf 26`, `+faststart`, `yuv420p`, `-an`; `still_frame({'focus': [204, 240]}) == 222`; `test_encode_writes_atomically` (a `produce` that raises leaves no target and no `.tmp`). → FAIL.
- [ ] Implement. Tune CRF on Act I (record each try: CRF, bytes) until ≤ 4 MB with no visible banding at the focus stills; use the same CRF for all acts; write posters (frame 1 of each act) and stills (frame `still_frame`) at 1280 and 640 wide, WebP q 80.
- [ ] Run tests → PASS. Run `python film/encode.py`; `ls -la public/film` sizes recorded.
- [ ] Stage.

### Task 4: Data guard, docs

**Files:** Create `tests/unit/filmData.test.ts`; Create `film/README.md`; Modify `docs/testing.md`, `docs/flow.md`, `docs/decisions.md`, `docs/implementation.md` (F2 status), `docs/STATUS.md`.

- [ ] Test first (`filmData.test.ts`): `film.json` has acts 1..3 whose beat ids, concatenated, equal `ACTS.flatMap(a => a.ids)`; every `focus` lies inside the act's duration and after its `pass` start; every referenced `src`, `tracks`, poster and still file exists under `public/` (both widths); each act MP4 ≤ 4 MiB and every file in `public/film` < 25 MiB; each tracks file parses and every track key's id is one of the nine. → FAIL before Task 3 outputs exist (run it first against an empty `public/film` by temporarily pointing at a missing dir, or simply order: it passes only once Tasks 2–3 are done).
- [ ] `film/README.md`: what each script does, the commands (render ≈ 8 h on the owner PC at low priority, `render_all.cmd`; `meta` re-export ≈ 45 s per act: `blender -b --python film/act1_shallows.py -- film/act1 meta`; `python film/page_data.py`, `--check`; `python film/encode.py`), where outputs go, and that frames are not in git.
- [ ] Docs: decision entry (split data: beats imported, tracks fetched; band crop 1280×536; CRF chosen); `testing.md` (film total size table, new tests); `flow.md` (film build flow); F2 status; STATUS.
- [ ] Run `npm run test:all` → exit 0. Stage.
