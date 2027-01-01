# Avyakt launch trailer

The edit is `edit.json`; this page explains it. Everything on screen is the film's own rendered frames or the real site, recorded in Chromium. Nothing was generated or bought in.

## Trailer, 45.3 s

| Time        | Shot                                            | Source                           | Source time   | Source frames |
| ----------- | ----------------------------------------------- | -------------------------------- | ------------- | ------------- |
| 00.00–03.75 | The ship, closing in                            | `film/act1/`                     | 0.40–4.15 s   | 11–100        |
| 03.75–06.15 | Same move, unbroken: past the ship to DEEPSIGHT | `film/act1/`                     | 4.15–6.55 s   | 101–158       |
| 06.15–08.55 | Through the rigging to the buoy                 | `film/act1/`                     | 10.60–13.00 s | 255–311       |
| 08.55–10.95 | Push in on Jal Drishti                          | `film/act1/`                     | 15.70–18.10 s | 378–435       |
| 10.95–13.35 | Under the whale to MarketTrace                  | `film/act1/`                     | 19.20–21.60 s | 462–518       |
| 13.35–16.35 | Earth, then the outpost                         | `film/act2/`                     | 1.90–4.90 s   | 47–118        |
| 16.35–19.35 | Push in on Karigar                              | `film/act2/`                     | 6.90–9.90 s   | 167–238       |
| 19.35–22.35 | Push in on SonicScript                          | `film/act2/`                     | 15.20–18.20 s | 366–437       |
| 22.35–24.35 | Down into the city, in rain                     | `film/act3/`                     | 1.60–3.60 s   | 39–86         |
| 24.35–28.35 | Anchor's sign: reveal and push in               | `film/act3/`                     | 5.40–9.40 s   | 131–226       |
| 28.35–30.35 | The alarm at the vault door                     | `film/act3/`                     | 27.10–29.10 s | 651–698       |
| 30.35–33.35 | Free flight, live WebGL                         | `/fly`, live capture             | 0.90–3.90 s   | 23–94         |
| 33.35–35.60 | The site's terminal: open anchor                | home page terminal, live capture | 0.10–2.35 s   | 3–56          |
| 35.60–37.10 | Anchor's case study                             | `/work/anchor`, live capture     | 0.00–1.50 s   | 1–36          |
| 37.10–39.35 | The Work directory                              | `/work`, live capture            | 0.00–2.25 s   | 1–54          |
| 39.35–45.35 | Dawn over the city, sinking to black            | `film/act3/`                     | 33.90–39.90 s | 815–914       |

Type: "What if a portfolio was a film?" over the ship; "I — BUILDS", "II — AGENTS", "III — SECURITY"; project names in the lower bar; "Explore. Interact. Discover." one word per feature; then AVYAKT, अव्यक्त, the line, the name and haragam.dev.

### Music

| Time  | Cue            | From   |
| ----- | -------------- | ------ |
| 00.00 | `opening.flac` | 8.25 s |
| 03.75 | `act1.flac`    | 0.00 s |
| 13.35 | `act2.flac`    | 0.00 s |
| 22.35 | `act3.flac`    | 0.00 s |
| 30.35 | `closing.flac` | 0.00 s |

Each act's picture cuts on that cue's bar lines (3.0, 2.4, 3.0, 2.0 and 3.0 s), which is why the acts start at 3.75, 13.35, 22.35 and 30.35 s and not on whole seconds. The new cue's first beat lands on the cut; the old one fades from 0.25 s before to 0.12 s after, under the site's own transition sweep. Act III ends on A major and the closing cue begins on D minor, its home chord. The closing cue plays through once and returns to that D minor for the last fade.

## Teaser, 15 s

| Time        | Shot                    | Source               | Source time   | Source frames |
| ----------- | ----------------------- | -------------------- | ------------- | ------------- |
| 00.00–03.00 | The ship, closing in    | `film/act1/`         | 1.20–4.20 s   | 30–101        |
| 03.00–05.00 | Jal Drishti             | `film/act1/`         | 16.10–18.10 s | 387–434       |
| 05.00–07.00 | Karigar                 | `film/act2/`         | 7.90–9.90 s   | 191–238       |
| 07.00–09.00 | Anchor                  | `film/act3/`         | 5.40–7.40 s   | 131–178       |
| 09.00–11.00 | Free flight, live WebGL | `/fly`, live capture | 1.80–3.80 s   | 44–91         |
| 11.00–15.00 | Dawn, sinking to black  | `film/act3/`         | 35.00–39.00 s | 841–914       |

### Music

| Time  | Cue            | From   |
| ----- | -------------- | ------ |
| 00.00 | `opening.flac` | 9.00 s |
| 03.00 | `act3.flac`    | 0.00 s |
| 11.00 | `closing.flac` | 0.00 s |

## Choices

- **The first cut is not a cut.** The camera sails past the ship as Act I's music arrives, in one move, so the opening does not feel like a slideshow.
- **Anchor holds longest** (4 s), and the alarm ends at its brightest, before the live site.
- **HORIZON is left out**: its film screen carries a mock evaluation panel. GallaSaathi and Crescendo Defence are left out for time.
- **The last shot is the film's own dawn**, sinking to black under the title.
- **24 fps throughout**, the film's own rate. No frames are repeated or invented, except that the dawn shot holds its last frame once the picture is already black.
- **No 4:5 version.** The 2.39:1 picture would fill a third of it, or lose the screens to cropping.

## Limits

- The film was rendered at 1280×720, so its picture is enlarged 1.5 times. The site shots and all type are native 1920 px.
- The site shots run on a stepped clock (one browser picture per film frame): real page, real input, real WebGL on the graphics card, but not a measure of live frame rate.
- Fly's DEEPSIGHT screen differs from the film's; that is what the live world shows today.

## Make it again

Needs the rendered frames in `film/act<n>/` (local only), FFmpeg, and Python with `opencv-python`, `numpy` and `soundfile`. Windows supplies the Devanagari font (Nirmala UI).

```
npm run build
node trailer/scripts/capture.mjs     # site shots → captures/
node trailer/scripts/type.mjs        # titles → source/type/, thumbnail → output/
python trailer/scripts/render.py     # mixes, trailer, LinkedIn copy, teaser → output/
python trailer/scripts/check.py      # measures the results
```

Fly needs a graphics card. If the script prints a software renderer (SwiftShader), record by hand: open `/fly` in Chrome at 1920×1080, pick Builds, hold W for four seconds while dragging slowly right, record at 60 fps, then run `ffmpeg -i clip.mp4 -vf "fps=24,crop=iw:iw*804/1920,scale=1920:804" trailer/captures/fly/f%04d.png`.
