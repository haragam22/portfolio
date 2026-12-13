"""Preview the real screens without a re-render: paste each project's capture onto the frames
already rendered in film/act<n>/, using the per-frame screen corners in film/act<n>/meta.json.

Writes film/patched/act<n>/f*.png (git-ignored); film/act<n>/ is never touched, so a later full
render (which skips frames that exist) is unaffected. Encode with:
  python film/encode.py --src film/patched

A preview, not the final look: the paste has no glass reflection and nothing in front of a screen
hides it. The colour per act is fitted to true Blender renders of the same screens (LOOK).

Usage: python film/patch_screens.py [--acts 1,2,3] [--out film/patched] [--jobs N]
"""
import argparse
import json
import os
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

FILM = Path(__file__).resolve().parent
SCREENS = FILM / 'assets' / 'screens'

# Per act, per channel (RGB, sRGB 0..1): out = lift + gain * src ** gamma, fitted by least squares on
# the 2026-12-13 Blender preview renders of all nine hold frames (RMS error 0.03-0.07); then the
# shader's scanlines (strength, lines) as in each act script's filmlib.screen_mat call.
LOOK = {
    1: {'gain': (0.793, 0.795, 0.8), 'lift': (-0.025, -0.027, -0.03), 'gamma': (1.0, 0.95, 1.0),
        'scan': 0.0, 'lines': 240},
    2: {'gain': (0.907, 0.896, 0.881), 'lift': (-0.004, -0.038, -0.012), 'gamma': (1.2, 0.95, 0.95),
        'scan': 0.25, 'lines': 240},
    3: {'gain': (0.693, 0.575, 0.559), 'lift': (0.116, 0.254, 0.276), 'gamma': (0.75, 0.75, 0.8),
        'scan': 0.18, 'lines': 300},
}


def corners_px(q, w, h):
    """meta.json quad [frame, BL, BR, TR, TL] (x, y fractions, y from the top) -> TL, TR, BR, BL pixels."""
    bl, br, tr, tl = (q[1:3], q[3:5], q[5:7], q[7:9])
    return np.array([[p[0] * w, p[1] * h] for p in (tl, tr, br, bl)], np.float32)


def visible(c, w, h):
    """Front-facing (clockwise on screen, y down), sane, and overlapping the frame."""
    if np.abs(c).max() > 4 * max(w, h):
        return False
    x, y = c[:, 0], c[:, 1]
    area = 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))
    if area < 50:
        return False
    return x.max() > 0 and x.min() < w and y.max() > 0 and y.min() < h


def look(shot, act):
    """The act's screen colour and scanlines, applied in the capture's own space (rows = screen v)."""
    p = LOOK[act]
    s = shot.astype(np.float32) / 255.0
    s = np.clip(np.array(p['lift'][::-1]) + np.array(p['gain'][::-1]) * s ** np.array(p['gamma'][::-1]), 0, 1)  # BGR
    if p['scan']:
        v = (np.arange(s.shape[0], dtype=np.float32) + 0.5) / s.shape[0]
        k = p['scan']
        m = (1 - k / 2 + k / 2 * np.sin(v * p['lines'] * np.pi)) / (1 - k / 2)
        s = np.clip(s * m[:, None, None], 0, 1)
    return (s * 255 + 0.5).astype(np.uint8)


def paste(frame, shot, corners):
    """Warp `shot` onto the quad `corners` (TL, TR, BR, BL) of `frame`; outside the quad is untouched."""
    h, w = frame.shape[:2]
    sh, sw = shot.shape[:2]
    src = np.array([[0, 0], [sw, 0], [sw, sh], [0, sh]], np.float32)
    m = cv2.getPerspectiveTransform(src, corners.astype(np.float32))
    warped = cv2.warpPerspective(shot, m, (w, h), flags=cv2.INTER_AREA)
    mask = cv2.warpPerspective(np.ones((sh, sw), np.float32), m, (w, h), flags=cv2.INTER_LINEAR)[..., None]
    out = frame.astype(np.float32) * (1 - mask) + warped.astype(np.float32) * mask
    return (out + 0.5).astype(np.uint8)


def _shots(act, keys):
    return {k: look(cv2.imread(str(SCREENS / f"{k.split(':')[0]}-screen.png")), act) for k in keys}


def _quads_by_frame(meta):
    by = {}
    for key, rows in meta['quads'].items():
        for r in rows:
            by.setdefault(r[0], []).append((key, r))
    return by


def _patch_range(act, frames, out_dir):
    meta = json.loads((FILM / f'act{act}' / 'meta.json').read_text(encoding='utf-8'))
    shots = _shots(act, meta['quads'].keys())
    by = _quads_by_frame(meta)
    for f in frames:
        src = FILM / f'act{act}' / f'f{f:04d}.png'
        dst = out_dir / f'f{f:04d}.png'
        img = cv2.imread(str(src))
        h, w = img.shape[:2]
        hits = [(k, corners_px(r, w, h)) for k, r in by.get(f, [])]
        hits = [(k, c) for k, c in hits if visible(c, w, h)]
        if not hits:
            shutil.copyfile(src, dst)
            continue
        for k, c in hits:
            img = paste(img, shots[k], c)
        cv2.imwrite(str(dst), img)
    return len(frames)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--acts', default='1,2,3')
    ap.add_argument('--out', type=Path, default=FILM / 'patched')
    ap.add_argument('--jobs', type=int, default=max(1, (os.cpu_count() or 2) - 2))
    a = ap.parse_args()
    for act in (int(x) for x in a.acts.split(',')):
        meta = json.loads((FILM / f'act{act}' / 'meta.json').read_text(encoding='utf-8'))
        out_dir = a.out / f'act{act}'
        out_dir.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(FILM / f'act{act}' / 'meta.json', out_dir / 'meta.json')
        frames = list(range(1, meta['total'] + 1))
        chunks = [frames[i::a.jobs] for i in range(a.jobs)]
        with ProcessPoolExecutor(a.jobs) as ex:
            n = sum(ex.map(_patch_range, [act] * len(chunks), chunks, [out_dir] * len(chunks)))
        print(f'act{act}: {n} frames -> {out_dir}', flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
