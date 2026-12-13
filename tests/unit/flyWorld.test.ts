import { describe, expect, it } from 'vitest';
import { quadGeometry } from '../../src/features/fly/world';

describe('fly screens', () => {
  it('lifts the screen off its bezel along the face normal, so the depth buffer never lets the bezel through', () => {
    // A 2 x 1 screen in the x/y plane, facing +z (loop BL, BR, TR, TL).
    const g = quadGeometry(
      [
        [0, 0, 0],
        [2, 0, 0],
        [2, 1, 0],
        [0, 1, 0],
      ],
      0.01,
    );
    const p = g.getAttribute('position');
    for (let i = 0; i < 4; i++) expect(p.getZ(i)).toBeCloseTo(0.01);
    expect(p.getX(1)).toBeCloseTo(2);
  });

  it('maps the image upright: bottom-left (0,0) to top-right (1,1)', () => {
    const g = quadGeometry([
      [0, 0, 0],
      [2, 0, 0],
      [2, 1, 0],
      [0, 1, 0],
    ]);
    expect(Array.from(g.getAttribute('uv').array)).toEqual([0, 0, 1, 0, 1, 1, 0, 1]);
  });
});
