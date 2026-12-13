/**
 * /fly flight maths (spec §5.3), pure so it can be tested: mouse-look, speed-limited flight with
 * optional inertia (off for reduced motion), a box the camera cannot leave (the world bounds and the
 * water surface), and the glide to a project's screen ("Next project"). three.js axes: y up, -z ahead.
 */
export type Vec3 = readonly [number, number, number];

export interface FlyState {
  pos: Vec3;
  yaw: number;
  pitch: number;
  vel: Vec3;
}
export interface FlyInput {
  /** -1..1 each: back/forward, left/right, down/up. */
  forward: number;
  right: number;
  up: number;
}
export interface FlyLimits {
  speed: number;
  /** How fast velocity eases to the wanted one (1/s). */
  accel: number;
  min: Vec3;
  max: Vec3;
  inertia: boolean;
}
export interface Pose {
  pos: Vec3;
  yaw: number;
  pitch: number;
  /** Vertical field of view (degrees); the film's lens at that hold. */
  fov?: number | undefined;
}

const PITCH = 1.48;
const MAX_DT = 0.1;

export function forwardOf(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(pitch);
  return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c];
}

export function look(s: FlyState, dx: number, dy: number, sens: number): FlyState {
  const pitch = Math.max(-PITCH, Math.min(PITCH, s.pitch - dy * sens));
  return { ...s, yaw: s.yaw - dx * sens, pitch };
}

export function step(s: FlyState, input: FlyInput, dt: number, lim: FlyLimits): FlyState {
  const t = Math.min(Math.max(dt, 0), MAX_DT);
  const f = forwardOf(s.yaw, s.pitch);
  const r: Vec3 = [Math.cos(s.yaw), 0, -Math.sin(s.yaw)];
  const want = [0, 1, 2].map((i) => (f[i] ?? 0) * input.forward + (r[i] ?? 0) * input.right) as [
    number,
    number,
    number,
  ];
  want[1] += input.up;
  const n = Math.hypot(...want);
  const goal = (n > 1 ? want.map((x) => (x / n) * lim.speed) : want.map((x) => x * lim.speed)) as [
    number,
    number,
    number,
  ];
  const k = lim.inertia ? 1 - Math.exp(-lim.accel * t) : 1;
  const vel = s.vel.map((v, i) => v + ((goal[i] ?? 0) - v) * k) as [number, number, number];
  const pos = s.pos.map((p, i) =>
    Math.max(lim.min[i] ?? -Infinity, Math.min(lim.max[i] ?? Infinity, p + (vel[i] ?? 0) * t)),
  ) as [number, number, number];
  return { ...s, pos, vel };
}

export function poseToAngles(pos: Vec3, target: Vec3): { yaw: number; pitch: number } {
  const d = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]];
  const [x = 0, y = 0, z = 0] = d;
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function glideAt(a: Pose, b: Pose, t: number): Pose {
  const u = smooth(Math.max(0, Math.min(1, t)));
  let dy = b.yaw - a.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy)); // the short way round
  return {
    pos: a.pos.map((p, i) => p + ((b.pos[i] ?? p) - p) * u) as unknown as Vec3,
    yaw: a.yaw + dy * u,
    pitch: a.pitch + (b.pitch - a.pitch) * u,
    fov: a.fov === undefined || b.fov === undefined ? (b.fov ?? a.fov) : a.fov + (b.fov - a.fov) * u,
  };
}
