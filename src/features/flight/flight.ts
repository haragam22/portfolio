// Free flight (archive/technical-dots.md §6.2), pure: key mapping and the camera integrator. Camera only; it
// never touches SpaceState rankings. Keys are ignored while any input has focus, except Escape,
// which always ends flight.

export type FlightKey = 'forward' | 'back' | 'left' | 'right' | 'up' | 'down' | 'boost';
export type KeyAction = { kind: 'hold'; key: FlightKey } | { kind: 'exit' } | null;

const MAP: Record<string, FlightKey> = {
  w: 'forward',
  s: 'back',
  a: 'left',
  d: 'right',
  e: 'up',
  q: 'down',
  shift: 'boost',
};

/** True for anything a visitor types into: fields, selects, sliders and contenteditable. */
export function isEditable(target: unknown): boolean {
  if (typeof target !== 'object' || target === null) return false;
  const t = target as { tagName?: unknown; isContentEditable?: unknown };
  if (t.isContentEditable === true) return true;
  const tag = typeof t.tagName === 'string' ? t.tagName.toUpperCase() : '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function keyAction(key: string, target: unknown): KeyAction {
  if (key === 'Escape') return { kind: 'exit' }; // always, even from an input
  if (isEditable(target)) return null;
  const k = MAP[key.toLowerCase()];
  return k ? { kind: 'hold', key: k } : null;
}

export interface Flight {
  pos: [number, number, number];
  vel: [number, number, number];
  yaw: number; // radians, 0 looks down −z
  pitch: number; // radians, clamped to ±1.3
}

export const SPEED = 0.9; // scene units per second
export const BOOST = 2.5;
export const TAU_IN = 0.25; // seconds to reach speed (~250 ms)
export const TAU_OUT = 0.6; // seconds to coast to a stop (~600 ms)
export const PITCH_LIMIT = 1.3;
export const BOUND = 6; // never fly off the map

export function look(f: Flight, dx: number, dy: number, sensitivity = 0.003): Flight {
  const yaw = f.yaw - (Number.isFinite(dx) ? dx : 0) * sensitivity;
  const pitch = Math.max(
    -PITCH_LIMIT,
    Math.min(PITCH_LIMIT, f.pitch - (Number.isFinite(dy) ? dy : 0) * sensitivity),
  );
  return { ...f, yaw, pitch };
}

/** One integration step. Inertia: velocity eases toward the wanted velocity (faster in than out). */
export function step(f: Flight, held: ReadonlySet<FlightKey>, dtSeconds: number): Flight {
  const dt = Math.min(0.1, Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0));
  const fx = -Math.sin(f.yaw) * Math.cos(f.pitch);
  const fy = Math.sin(f.pitch);
  const fz = -Math.cos(f.yaw) * Math.cos(f.pitch);
  const rx = Math.cos(f.yaw);
  const rz = -Math.sin(f.yaw);
  const ax = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
  const sx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
  const ux = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0);
  const speed = SPEED * (held.has('boost') ? BOOST : 1);
  const want: [number, number, number] = [
    (ax * fx + sx * rx) * speed,
    (ax * fy + ux) * speed,
    (ax * fz + sx * rz) * speed,
  ];
  const moving = ax !== 0 || sx !== 0 || ux !== 0;
  const k = 1 - Math.exp(-dt / (moving ? TAU_IN : TAU_OUT));
  const vel = f.vel.map((v, i) => v + ((want[i] ?? 0) - v) * k) as [number, number, number];
  const pos = f.pos.map((p, i) => Math.max(-BOUND, Math.min(BOUND, p + (vel[i] ?? 0) * dt))) as [
    number,
    number,
    number,
  ];
  // Level by construction: the camera has no roll.
  return { ...f, pos, vel };
}

/** Start flight from where the camera is and what it looks at. */
export function fromCamera(pos: [number, number, number], target: [number, number, number]): Flight {
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const h = Math.hypot(dx, dz) || 1e-9;
  return { pos: [...pos], vel: [0, 0, 0], yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, h) };
}

/** The point one unit ahead of the camera, for lookAt. */
export function lookTarget(f: Flight): [number, number, number] {
  return [
    f.pos[0] - Math.sin(f.yaw) * Math.cos(f.pitch),
    f.pos[1] + Math.sin(f.pitch),
    f.pos[2] - Math.cos(f.yaw) * Math.cos(f.pitch),
  ];
}
