# film/ — the three-worlds film

The home page's film and its data are made here. Design: `docs/superpowers/specs/2026-12-12-film-site-design.md`.

| File                                                | What it does                                                                                                                                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `filmlib.py`                                        | Shared Blender helpers: scene setup, models, camera keys for the stations, render loop (skips finished frames, so renders resume), `export_meta` (per-frame screen quads and boxes).          |
| `act1_shallows.py`, `act2_moon.py`, `act3_heist.py` | One act each: Builds (shallows at dusk), Agents (lunar outpost), Security (night-city heist).                                                                                                 |
| `render_all.cmd`                                    | Renders acts 1–3 one after another (Windows; run it at low priority).                                                                                                                         |
| `page_data.py`                                      | `meta.json` → `src/data/film.json` (the clock, imported at build time) + `public/film/tracks-act<n>.json` (hotspot tracks, fetched by the page). `--check` compares with the committed files. |
| `encode.py`                                         | Rendered PNGs → `public/film/act<n>.mp4`, posters, act openers and project stills (WebP, 1280 and 640 wide).                                                                                  |
| `tests/`                                            | pytest for both scripts (run by `npm run test:ml` and CI).                                                                                                                                    |

## Not in git

- `assets/screens/` — the nine project captures (`<id>-screen.png`, cropped per act) shown on the film's screens; sources in `docs/last-lap.md` A.
- `score/build/` — the compiled score WAVs.

- `act<n>/f*.png`: the rendered frames (≈ 2.2 GB; 714 + 714 + 914 frames at 1280×720).
- `assets/`: models, HDRIs and textures (≈ 0.5 GB). All CC0 from [Poly Haven](https://polyhaven.com) unless noted: belfast_sunset_puresky, kiara_8_sunset, kloppenheim_06_puresky and cobblestone_street_night (HDRIs, `.exr`); bronze_ray_statue, bronze_shark_statue, bronze_whale_statue, coast_rocks_01, coast_rocks_02, concrete_road_barrier, covered_car, dutch_ship_medium, large_iron_gate, metal_trash_can, modular_electricity_poles, modular_fire_escape, modular_urban_apartments_facade, moon_rock_01, moon_rock_03, moon_rock_05, moon_rock_06, ocean_buoy, portable_searchlight, rollershutter_door, security_camera_01, security_camera_02, security_light, ship_pinnace, street_lamp_01, utility_box_01, vintage_radio_transceiver, vintage_spacecraft_instrument (glTF, 1k or 2k); `tex/` (Poly Haven textures); `nasa/earth.png` (NASA Blue Marble). Download each into `assets/<name>/` as `filmlib.py` expects.

## Commands

Blender: `B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"`.

| Step                                              | Command                                                                                                            | Time (owner PC) |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------- |
| Render all acts                                   | `film\render_all.cmd` (start it with low priority: `start /low film\render_all.cmd`)                               | ≈ 8 h           |
| Render one act                                    | `"$B" -b --python film/act1_shallows.py -- film/act1 all`                                                          | ≈ 2–3 h         |
| Re-export the screen data only (frames untouched) | `"$B" -b --python film/act1_shallows.py -- film/act1 meta`                                                         | ≈ 45 s per act  |
| Film data                                         | `python film/page_data.py` (then `--check` must print `identical`)                                                 | seconds         |
| Encode                                            | `python film/encode.py` (options: `--only video`, `--only posters`, `--only stills`, `--acts 2`, `--crf N`)        | ≈ 5 min         |
| Tests                                             | `python -m pytest film/tests -q`                                                                                   | seconds         |
| Score (3 loops → `public/audio/`)                 | `<venv>/python film/score/render_score.py --wbc <sonicscript>/sonic_script` (venv with SonicScript's requirements) | ≈ 1 min         |

The camera must stay identical between a render and its `meta.json`, or the outlines drift off the screens: after any camera change, re-render the act (or at least re-export `meta` and re-render) before encoding.

## Encoding choices

- Only the 2.39:1 band is encoded (1280×536, rows 92..627); the page draws no bars over the video.
- H.264, yuv420p, `+faststart`, no audio, keyframe every 2 frames (smooth scrubbing; the page plays each act from memory).
- CRF per act (`CRF_BY_ACT` in `encode.py`): 26, 31, 29 → 6.6, 8.6 and 7.3 MB with GOP 2 (2026-12-12). Act II's starfield costs the most.
- No dissolves baked in: the page crossfades acts over `xf` (0.5 s).
