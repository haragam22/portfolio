"""film/patch_screens.py: paste the real captures onto already-rendered frames (preview without a re-render)."""
import sys
from pathlib import Path

import numpy as np

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM))
import patch_screens as ps  # noqa: E402


def test_quad_corners_become_pixel_corners_top_left_first():
    # meta.json quads: [frame, BL, BR, TR, TL] as x, y fractions with y from the top.
    q = [222, 0.1, 0.9, 0.8, 0.9, 0.8, 0.2, 0.1, 0.2]
    c = ps.corners_px(q, 1000, 500)
    assert c.tolist() == [[100, 100], [800, 100], [800, 450], [100, 450]]


def test_quads_behind_or_mirrored_are_skipped():
    assert ps.visible(ps.corners_px([1, 0.1, 0.9, 0.8, 0.9, 0.8, 0.2, 0.1, 0.2], 1000, 500), 1000, 500)
    mirrored = [1, 0.8, 0.9, 0.1, 0.9, 0.1, 0.2, 0.8, 0.2]   # seen from behind: winding flips
    assert not ps.visible(ps.corners_px(mirrored, 1000, 500), 1000, 500)
    off = [1, 5.0, 5.9, 5.8, 5.9, 5.8, 5.2, 5.0, 5.2]
    assert not ps.visible(ps.corners_px(off, 1000, 500), 1000, 500)


def test_paste_fills_only_inside_the_quad():
    frame = np.zeros((50, 100, 3), np.uint8)
    shot = np.full((30, 45, 3), 200, np.uint8)
    out = ps.paste(frame, shot, np.array([[10, 10], [60, 10], [60, 40], [10, 40]], np.float32))
    assert out[25, 35].tolist() == [200, 200, 200]
    assert out[5, 5].tolist() == [0, 0, 0] and out[45, 80].tolist() == [0, 0, 0]
