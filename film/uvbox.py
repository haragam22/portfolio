"""Real UVs for the film's world-space box-projected textures (Act III's brick and street), and the
lit-window texture that replaces the film's procedural windows. No bpy: export_world.py calls it,
film/tests/test_uvbox.py tests it.

The film maps its images by world position (Geometry > Position > Mapping, box projection) and draws
its windows with maths on that position. glTF can only carry image textures on UV sets, so the
export writes the same projection into UVs and the same window grid into a small tiling texture.
"""
import random

# The film's window grid (act3_heist.building_mat): cells 3.2 m along y, 3.4 m up; a window fills
# 0.22-0.78 of a cell across and 0.22-0.75 of it up; about 40% are lit, warm or cool.
CELL_Y, CELL_Z = 3.2, 3.4
WIN_X, WIN_Y = (0.22, 0.78), (0.22, 0.75)
LIT = 0.4
WARM, COOL = (1.0, 0.55, 0.22), (0.75, 0.82, 1.0)
CELLS = 16          # cells per side of the tiling texture (51 m by 54 m before it repeats)
CELL_PX = 32


def _axis(n):
    """Index of the normal's dominant axis."""
    a = [abs(c) for c in n]
    return a.index(max(a))


def box_uv(p, n, scale):
    """Box projection of world point p with normal n, as Blender's BOX image projection does it."""
    k = _axis(n)
    a, b = [(1, 2), (0, 2), (0, 1)][k]
    return (p[a] * scale, p[b] * scale)


def window_uv(p, n):
    """UV in the window texture. Only walls facing along x have windows in the film (the grid runs
    along y); roofs and other walls land in row 0, which is always dark."""
    if _axis(n) != 0:
        return (0.5 / CELLS, 0.5 / CELLS)
    return (p[1] / CELL_Y / CELLS, p[2] / CELL_Z / CELLS)


def window_pixels(seed):
    """RGBA floats, row 0 at the bottom (Blender's order), CELLS x CELLS cells of CELL_PX pixels.
    Row 0 is the street floor (the film starts windows above 3.6 m), so it stays dark."""
    rng = random.Random(seed)
    px = CELLS * CELL_PX
    out = [0.0] * (px * px * 4)
    for cy in range(1, CELLS):
        for cx in range(CELLS):
            if rng.random() >= LIT:
                continue
            t = rng.random()
            col = [w + (c - w) * t for w, c in zip(WARM, COOL)]
            for y in range(int(WIN_Y[0] * CELL_PX), int(WIN_Y[1] * CELL_PX)):
                row = (cy * CELL_PX + y) * px
                for x in range(int(WIN_X[0] * CELL_PX), int(WIN_X[1] * CELL_PX)):
                    i = (row + cx * CELL_PX + x) * 4
                    out[i:i + 4] = [*col, 1.0]
    for i in range(3, len(out), 4):
        out[i] = 1.0
    return out
