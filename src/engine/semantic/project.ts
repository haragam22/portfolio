// PCA projection into scene units (archive/technical-dots.md §4.2). Mirrors linalg.project × scale.
import type { Projection } from './types';

export type Vec3 = [number, number, number];

/** scale · W (x − mu): where a vector (record or steered query) sits on the map. */
export function projectPoint(x: ArrayLike<number>, p: Projection): Vec3 {
  const dim = p.mean.length;
  const out: Vec3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    let s = 0;
    const row = k * dim;
    for (let d = 0; d < dim; d++) s += (p.components[row + d] ?? 0) * ((x[d] ?? 0) - (p.mean[d] ?? 0));
    out[k] = s * p.scale;
  }
  return out;
}

/** scale · W v: a direction (e.g. a steering axis) in scene units, no mean shift. */
export function projectDirection(v: ArrayLike<number>, p: Projection): Vec3 {
  const dim = p.mean.length;
  const out: Vec3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    let s = 0;
    const row = k * dim;
    for (let d = 0; d < dim; d++) s += (p.components[row + d] ?? 0) * (v[d] ?? 0);
    out[k] = s * p.scale;
  }
  return out;
}
