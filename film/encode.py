"""Encode the rendered frames for the site (needs film/act<n>/f*.png and ffmpeg).

  public/film/act<n>.mp4                 H.264, the 2.39:1 band only (1280x536), graded, short GOP for scrubbing
  public/film/posters/act<n>-<w>.webp    frame 1 of each act (the video poster: the home's first paint)
  public/film/posters/act<n>-opener-<w>.webp  4 s into the act: the world, before the first screen (stills act opener)
  public/film/stills/<id>-<w>.webp       the middle of each project's focus hold (stills version, /fly fallback)

Widths: 1280 and 640. No dissolves are baked in: the page crossfades acts.

Usage: python film/encode.py [--crf N] [--gop N] [--only video|posters|stills] [--acts 1,2,3] [--src DIR]
  --src: read DIR/act<n>/f*.png instead of film/act<n> (e.g. film/patched, from patch_screens.py)
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

FILM = Path(__file__).resolve().parent
ROOT = FILM.parent
OUT = ROOT / 'public' / 'film'
CROP = 'crop=1280:536:0:92'   # the band: rows 92..627 of the 1280x720 render
GRADE = 'eq=contrast=1.05:saturation=1.0,vignette=angle=PI/5.5'
WIDTHS = (1280, 640)
# Keyframe every 2 frames: a scroll seek decodes at most 2 frames, fast even on hardware decoders
# that reset on every seek (owner's smoothness check, 2026-12-12; GOP 6 was not smooth enough).
GOP = 2
# Tuned per act to the ~4 MB target (docs/decisions.md): Act II's starfield and regolith cost the
# most; at CRF 31-32 only the stars soften, the screens stay clean.
CRF_BY_ACT = {1: 26, 2: 32, 3: 29}  # Act II 31 -> 32 (2026-12-13): the real screens cost ~0.9 MB
# Phones (F3b, owner chose 4:3 on 2026-12-12): the centre 4:3 of the full render, 640x480, played forward
# (never scrubbed), so keyframes can be sparse; tuned per act to <= 3 MB.
PHONE_CROP = 'crop=960:720:160:0'
PHONE_GOP = 48
PHONE_CRF_BY_ACT = {1: 24, 2: 28, 3: 26}


def ffmpeg_args(act: int, crf: int, gop: int, out: str = 'out.mp4', src: Path = FILM) -> list:
    src = str(Path(src) / f'act{act}' / 'f%04d.png')
    return ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '24', '-i', src,
            '-vf', f'{CROP},{GRADE},format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'film',
            '-crf', str(crf), '-g', str(gop), '-keyint_min', str(gop), '-sc_threshold', '0',
            '-movflags', '+faststart', '-an', out]


def phone_args(act: int, crf: int, out: str = 'out.mp4', src: Path = FILM) -> list:
    src = str(Path(src) / f'act{act}' / 'f%04d.png')
    return ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '24', '-i', src,
            '-vf', f'{PHONE_CROP},{GRADE},scale=640:480,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow',
            '-tune', 'film', '-crf', str(crf), '-g', str(PHONE_GOP), '-keyint_min', '12',
            '-movflags', '+faststart', '-an', out]


def phone_image_args(png: Path, out: str) -> list:
    return ['ffmpeg', '-loglevel', 'error', '-y', '-i', str(png), '-vf', f'{PHONE_CROP},{GRADE},scale=640:480',
            '-c:v', 'libwebp', '-quality', '78', '-frames:v', '1', out]


def image_args(png: Path, width: int, out: str) -> list:
    scale = '' if width == 1280 else f',scale={width}:-2'
    return ['ffmpeg', '-loglevel', 'error', '-y', '-i', str(png), '-vf', f'{CROP},{GRADE}{scale}',
            '-c:v', 'libwebp', '-quality', '80', '-frames:v', '1', out]


def still_frame(beat: dict) -> int:
    a, b = beat['focus']
    return (a + b) // 2


def opener_frame(meta: dict) -> int:
    # 4 s in: past the act's black or sky-match opening, before the first screen fills the frame.
    return min(96, meta['beats'][0]['pass'][0])


def atomic_write(target: Path, produce) -> None:
    """Run produce(tmp) and move tmp onto target only if it succeeds; never leave a partial file."""
    tmp = target.with_name(target.stem + '.tmp' + target.suffix)
    try:
        produce(tmp)
        tmp.replace(target)
    finally:
        if tmp.exists():
            tmp.unlink()


def run(args: list) -> None:
    subprocess.run(args, check=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--crf', type=int, help='override the per-act CRF')
    ap.add_argument('--gop', type=int, default=GOP)
    ap.add_argument('--only', choices=['video', 'posters', 'stills', 'phone'])
    ap.add_argument('--acts', default='1,2,3')
    ap.add_argument('--src', type=Path, default=FILM, help='frames root holding act<n>/f*.png')
    a = ap.parse_args()
    acts = [int(x) for x in a.acts.split(',')]
    for d in (OUT, OUT / 'posters', OUT / 'stills', OUT / 'phone'):
        d.mkdir(parents=True, exist_ok=True)
    for n in acts:
        frames = a.src / f'act{n}'
        if not (frames / 'f0001.png').exists():
            print(f'act{n}: no rendered frames in {frames}; render first (film/README.md)', file=sys.stderr)
            return 1
        meta = json.loads((FILM / f'act{n}' / 'meta.json').read_text(encoding='utf-8'))
        if a.only in (None, 'video'):
            target = OUT / f'act{n}.mp4'
            atomic_write(target, lambda tmp: run(ffmpeg_args(n, a.crf or CRF_BY_ACT[n], a.gop, str(tmp), a.src)))
            print(target.relative_to(ROOT).as_posix(), target.stat().st_size, 'bytes')
        if a.only in (None, 'phone'):
            target = OUT / 'phone' / f'act{n}.mp4'
            atomic_write(target, lambda tmp: run(phone_args(n, a.crf or PHONE_CRF_BY_ACT[n], str(tmp), a.src)))
            print(target.relative_to(ROOT).as_posix(), target.stat().st_size, 'bytes')
            for name, png in (('poster', frames / 'f0001.png'),
                              *((b['id'], frames / f'f{still_frame(b):04d}.png') for b in meta['beats'])):
                t = OUT / 'phone' / f'act{n}-{name}.webp' if name == 'poster' else OUT / 'phone' / f'{name}.webp'
                atomic_write(t, lambda tmp: run(phone_image_args(png, str(tmp))))
        if a.only in (None, 'posters'):
            opener = frames / f'f{opener_frame(meta):04d}.png'
            for w in WIDTHS:
                t = OUT / 'posters' / f'act{n}-{w}.webp'
                atomic_write(t, lambda tmp: run(image_args(frames / 'f0001.png', w, str(tmp))))
                t = OUT / 'posters' / f'act{n}-opener-{w}.webp'
                atomic_write(t, lambda tmp: run(image_args(opener, w, str(tmp))))
        if a.only in (None, 'stills'):
            for beat in meta['beats']:
                png = frames / f'f{still_frame(beat):04d}.png'
                for w in WIDTHS:
                    t = OUT / 'stills' / f"{beat['id']}-{w}.webp"
                    atomic_write(t, lambda tmp: run(image_args(png, w, str(tmp))))
    return 0


if __name__ == '__main__':
    sys.exit(main())
