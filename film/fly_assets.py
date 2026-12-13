"""Package the /fly worlds (spec §5.3) into public/fly/act<n>/.

Inputs (local, git-ignored): film/fly/act<n>/{world.glb,scene.json,sky.hdr} from export_world.py, and the
rendered film frames film/act<n>/f####.png. Outputs, committed:
  public/fly/act<n>/world.glb    simplified, quantised (KHR_mesh_quantization: no decoder, CSP unchanged),
                                 textures WebP at 1024 px
  public/fly/act<n>/scene.json   as exported, plus each screen's texture path
  public/fly/act<n>/sky.hdr      1024x512 HDRI
  public/fly/act<n>/<id>.webp    each project's screen, rectified from the film frame at its hold, so the
                                 live screen shows exactly what the film shows

Run: python film/fly_assets.py [act ...]   (needs npx for @gltf-transform/cli)
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
GLTF_TRANSFORM = '@gltf-transform/cli@4.5.1'
SCREEN_W = 1024
# Per-world look for the browser: haze as fog, the mirror's tint for calm water (sRGB).
LOOK = {1: {'waterTint': '#8a96a3'}, 2: {}, 3: {'fog': {'color': '#0b1420', 'density': 0.018}, 'envScale': 0.35, 'lightScale': 0.3}}
FRAME = (1280, 720)


def perspective_coeffs(dst: list[tuple[float, float]], src: list[tuple[float, float]]) -> list[float]:
    """PIL PERSPECTIVE coefficients mapping each output point dst[i] to the input point src[i]."""
    rows, rhs = [], []
    for (x, y), (u, v) in zip(dst, src):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); rhs.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); rhs.append(v)
    return solve(rows, rhs)


def solve(a: list[list[float]], b: list[float]) -> list[float]:
    """Gaussian elimination with partial pivoting (8x8; no numpy needed)."""
    n = len(b)
    m = [row[:] + [b[i]] for i, row in enumerate(a)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(m[r][c]))
        m[c], m[p] = m[p], m[c]
        for r in range(n):
            if r != c and m[c][c]:
                f = m[r][c] / m[c][c]
                m[r] = [x - f * y for x, y in zip(m[r], m[c])]
    return [m[i][n] / m[i][i] for i in range(n)]


def screen_size(corners: list[list[float]]) -> tuple[int, int]:
    """Texture size from the screen's world corners (loop BL, BR, TR, TL): width SCREEN_W, true aspect."""
    def d(a: list[float], b: list[float]) -> float:
        return sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5
    w, h = d(corners[0], corners[1]), d(corners[1], corners[2])
    return SCREEN_W, max(2, round(SCREEN_W * h / w / 2) * 2)


def quad_at(meta: dict, key: str, frame: int) -> list[tuple[float, float]]:
    """The screen's four corners in pixels (loop BL, BR, TR, TL) at the meta row nearest `frame`."""
    rows = meta['quads'][key]
    r = min(rows, key=lambda row: abs(row[0] - frame))
    return [(r[1 + 2 * i] * FRAME[0], r[2 + 2 * i] * FRAME[1]) for i in range(4)]


def rectify(frame_png: Path, quad: list[tuple[float, float]], size: tuple[int, int], out: Path) -> None:
    w, h = size
    dst = [(0, h), (w, h), (w, 0), (0, 0)]
    img = Image.open(frame_png).convert('RGB')
    img.transform(size, Image.Transform.PERSPECTIVE, perspective_coeffs(dst, quad), Image.Resampling.BICUBIC).save(
        out, 'WEBP', quality=82, method=6)


def package(act: int) -> None:
    src = HERE / 'fly' / f'act{act}'
    out = ROOT / 'public' / 'fly' / f'act{act}'
    out.mkdir(parents=True, exist_ok=True)
    scene = json.loads((src / 'scene.json').read_text(encoding='utf8'))
    meta = json.loads((HERE / f'act{act}' / 'meta.json').read_text(encoding='utf8'))
    holds = {p['id']: p['frame'] for p in scene['poses']}
    scene['textures'] = {}
    scene.update(LOOK.get(act, {}))
    for sid, corners in scene['screens'].items():
        frame = holds[sid]
        name = f'{sid}.webp'
        rectify(HERE / f'act{act}' / f'f{frame:04d}.png', quad_at(meta, f'{sid}:screen', frame), screen_size(corners),
                out / name)
        scene['textures'][sid] = name
    subprocess.run(['npx', '-y', GLTF_TRANSFORM, 'optimize', str(src / 'world.glb'), str(out / 'world.glb'),
                    '--compress', 'quantize', '--texture-compress', 'webp', '--texture-size', '1024',
                    '--simplify', 'true', '--simplify-ratio', '0.05', '--simplify-error', '0.002'],
                   check=True, shell=sys.platform == 'win32')
    if scene['sky']['file']:
        shutil.copyfile(src / 'sky.hdr', out / 'sky.hdr')
    if (src / 'sky.webp').exists():
        shutil.copyfile(src / 'sky.webp', out / 'sky.webp')   # sharp background (export_world.py)
        scene['sky']['background'] = 'sky.webp'
    (out / 'scene.json').write_text(json.dumps(scene, indent=1) + '\n', encoding='utf8')
    print('packaged act', act, sum(f.stat().st_size for f in out.iterdir()), 'bytes')


if __name__ == '__main__':
    for a in [int(x) for x in sys.argv[1:]] or [1, 2, 3]:
        package(a)
