"""film/fly_assets.py: screen rectification maths and the packaged /fly files."""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'film'))
import fly_assets as A  # noqa: E402


def apply(c, x, y):
    d = c[6] * x + c[7] * y + 1
    return ((c[0] * x + c[1] * y + c[2]) / d, (c[3] * x + c[4] * y + c[5]) / d)


def test_perspective_maps_each_output_corner_to_its_input_corner():
    dst = [(0, 500), (1000, 500), (1000, 0), (0, 0)]
    src = [(100, 600), (900, 640), (880, 120), (130, 90)]
    c = A.perspective_coeffs(dst, src)
    for (x, y), (u, v) in zip(dst, src):
        pu, pv = apply(c, x, y)
        assert pu == pytest.approx(u, abs=1e-6) and pv == pytest.approx(v, abs=1e-6)


def test_screen_texture_keeps_the_screen_aspect_at_1024_wide():
    assert A.screen_size([[0, 0, 0], [3.2, 0, 0], [3.2, 1.8, 0], [0, 1.8, 0]]) == (1024, 576)


def test_quad_at_picks_the_nearest_row_and_scales_to_pixels():
    meta = {'quads': {'a:screen': [[10, 0, 1, 1, 1, 1, 0, 0, 0], [20, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]]}}
    assert A.quad_at(meta, 'a:screen', 12) == [(0, 720), (1280, 720), (1280, 0), (0, 0)]


def packaged():
    return sorted((ROOT / 'public' / 'fly').glob('act[123]'))


def test_act_one_is_packaged():
    assert (ROOT / 'public' / 'fly' / 'act1' / 'world.glb').exists()


def test_every_packaged_world_is_complete_and_small():
    for d in packaged():
        scene = json.loads((d / 'scene.json').read_text(encoding='utf8'))
        assert (d / 'world.glb').stat().st_size < 12 * 2**20, d
        assert len(scene['screens']) == 3 and set(scene['textures']) == set(scene['screens']), d
        for name in scene['textures'].values():
            assert (d / name).exists(), name
        assert [p['id'] for p in scene['poses']][0] == '_start' and len(scene['poses']) == 4, d
