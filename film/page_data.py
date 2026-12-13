"""Film data for the site, from each act's meta.json (written by Blender's `meta` export).

Writes:
  src/data/film.json            the film clock: acts, their videos/posters, beats (imported at build time)
  public/film/tracks-act<n>.json per-frame hotspot tracks for one act (fetched by the page, F3)

Coordinates are fractions of the 2.39:1 band the video is cropped to (1280x536 out of the
1280x720 render, rows 92..627); times are act-local seconds, (frame - 1) / 24.

Usage: python film/page_data.py [--root REPO] [--check]
  --check  rebuild in memory and compare with the committed files (exit 1 and list them if they
           differ). Needs only the meta.json files, not the rendered frames.
"""
import argparse
import json
import sys
from pathlib import Path

FPS = 24
XF = 0.5                      # page crossfade between acts (s)
FRAME_H, BAND_H = 720, 536    # render height, band height (1280 / 2.39, even)
BAND_TOP = (FRAME_H - BAND_H) // 2


def r3(v: float) -> float:
    return round(v, 3)


def band_y(y_frame: float) -> float:
    """A y fraction of the full frame (0 top) as a fraction of the band. Off-band stays off-band."""
    return r3((y_frame * FRAME_H - BAND_TOP) / BAND_H)


def t_of(frame: int) -> float:
    return r3((frame - 1) / FPS)


def build(metas: list) -> tuple:
    acts, tracks = [], []
    for n, m in enumerate(metas, start=1):
        beats = [{'id': b['id'], 'pass': [t_of(f) for f in b['pass']], 'focus': [t_of(f) for f in b['focus']],
                  'still': f"/film/stills/{b['id']}"} for b in m['beats']]
        acts.append({'n': n, 'frames': m['total'], 'duration': r3(m['total'] / FPS), 'src': f'/film/act{n}.mp4',
                     'poster': f'/film/posters/act{n}', 'opener': f'/film/posters/act{n}-opener', 'tracks': f'/film/tracks-act{n}.json', 'beats': beats})
        quads = {k: [[t_of(r[0])] + [r3(v) if i % 2 == 0 else band_y(v) for i, v in enumerate(r[1:])] for r in rows]
                 for k, rows in m.get('quads', {}).items()}
        boxes = {k: [[t_of(r[0]), r3(r[1]), band_y(r[2]), r3(r[3]), band_y(r[4])] for r in rows]
                 for k, rows in m['boxes'].items()}
        tracks.append({'quads': quads, 'boxes': boxes})
    film = {'fps': FPS, 'xf': XF, 'band': {'w': 1280, 'h': BAND_H, 'top': BAND_TOP}, 'acts': acts}
    return film, tracks


def outputs(root: Path) -> dict:
    metas = [json.loads((root / 'film' / f'act{n}' / 'meta.json').read_text(encoding='utf-8')) for n in (1, 2, 3)]
    film, tracks = build(metas)
    out = {root / 'src' / 'data' / 'film.json': json.dumps(film, indent=1) + '\n'}
    for n, t in enumerate(tracks, start=1):
        out[root / 'public' / 'film' / f'tracks-act{n}.json'] = json.dumps(t, separators=(',', ':')) + '\n'
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=str(Path(__file__).resolve().parents[1]))
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    root = Path(a.root)
    out = outputs(root)
    if a.check:
        stale = [p for p, text in out.items() if not p.exists() or p.read_text(encoding='utf-8') != text]
        for p in stale:
            print('differs:', p.relative_to(root).as_posix())
        print('identical' if not stale else f'{len(stale)} file(s) differ; run python film/page_data.py')
        return 1 if stale else 0
    for p, text in out.items():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding='utf-8', newline='\n')
        print(p.relative_to(root).as_posix(), len(text.encode()), 'bytes')
    return 0


if __name__ == '__main__':
    sys.exit(main())
