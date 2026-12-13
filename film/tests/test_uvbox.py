"""film/uvbox.py: real UVs for the film's world-space box-projected textures, and the window texture."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'film'))
import uvbox as U  # noqa: E402


def test_box_uv_uses_the_two_axes_across_the_face_at_the_film_scale():
    # A wall facing +x: the texture runs along y and z, scaled like the film's Mapping node (0.5).
    assert U.box_uv((14.0, 4.0, 6.0), (1.0, 0.0, 0.0), 0.5) == (2.0, 3.0)
    # Facing -y: x and z.
    assert U.box_uv((2.0, 9.0, 6.0), (0.1, -0.9, 0.0), 0.5) == (1.0, 3.0)
    # Facing up (street, roofs): x and y.
    assert U.box_uv((2.0, 8.0, 0.0), (0.0, 0.0, 1.0), 0.5) == (1.0, 4.0)


def test_window_uv_follows_the_film_grid_and_keeps_roofs_and_end_walls_dark():
    # The film's grid: cells 3.2 m along y and 3.4 m up; the texture holds CELLS x CELLS of them.
    u, v = U.window_uv((14.0, 3.2 * 3, 3.4 * 2), (1.0, 0.0, 0.0))
    assert (round(u * U.CELLS, 6), round(v * U.CELLS, 6)) == (3.0, 2.0)
    # Roofs and walls facing along y have no windows in the film: they map into the dark bottom row.
    for n in ((0.0, 0.0, 1.0), (0.0, 1.0, 0.0)):
        _, v = U.window_uv((14.0, 5.0, 20.0), n)
        assert 0 <= v * U.CELLS < 1


def test_window_texture_is_dark_on_the_ground_floor_and_between_windows():
    px = U.CELL_PX * U.CELLS
    img = U.window_pixels(seed=1.0)
    assert len(img) == px * px * 4

    def at(cx, cy, fx, fy):
        x = int((cx + fx) * U.CELL_PX); y = int((cy + fy) * U.CELL_PX)
        return img[(y * px + x) * 4: (y * px + x) * 4 + 3]

    for cx in range(U.CELLS):
        assert at(cx, 0, 0.5, 0.5) == [0.0, 0.0, 0.0]          # row 0 (the street floor): no windows
        for cy in range(1, U.CELLS):
            assert at(cx, cy, 0.1, 0.5) == [0.0, 0.0, 0.0]     # the brick between windows
    lit = sum(at(cx, cy, 0.5, 0.5) != [0.0, 0.0, 0.0] for cx in range(U.CELLS) for cy in range(1, U.CELLS))
    total = U.CELLS * (U.CELLS - 1)
    assert 0.25 * total < lit < 0.55 * total                    # the film lights about 40%


def test_window_texture_differs_by_seed_and_is_repeatable():
    assert U.window_pixels(seed=1.0) == U.window_pixels(seed=1.0)
    assert U.window_pixels(seed=1.0) != U.window_pixels(seed=2.0)
