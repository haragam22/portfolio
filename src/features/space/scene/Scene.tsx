// The 3D map (archive/technical-dots.md §2 "scene"): renders SpaceState, never defines semantic truth.
// One instanced mesh for every point, flat (unlit) materials, frameloop "demand": a frame is
// drawn only when state changes or the camera is still easing, so idle cost is zero.
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { projectPoint, type SpaceData, type StoryLeg } from '../../../engine/semantic';
import { legIndexAt, splineParam } from '../../story/progress';
import type { StoryHandle } from '../../story/controller';
import {
  fromCamera,
  keyAction,
  look,
  lookTarget,
  step,
  type Flight,
  type FlightKey,
} from '../../flight/flight';
import { DOMAINS } from '../../../lib/site';
import type { Store } from '../store';
import { computeView, neighbours, point, recordAt, regions } from '../derive';

export interface SceneColors {
  contam: string;
  bg: string;
  text: string;
  muted: string;
  faint: string;
  edge: string;
  signal: string;
}

export interface SceneProps {
  data: SpaceData;
  store: Store;
  colors: SceneColors;
  reduced: boolean;
  overlay: HTMLElement;
  onFail: (reason: string) => void;
  /** Story mode (home): the camera follows the scroll along a spline through the legs. */
  story?: { legs: StoryLeg[]; handle: StoryHandle };
}

const TAU = 0.28; // camera easing time constant, seconds
const FOV = 42;
const DIST_NEAR = 1.6;

/** Camera distance that fits every point (a bounding sphere) in the narrower field of view. */
export function fitDistance(data: SpaceData, aspect: number): number {
  let r = 0;
  for (let i = 0; i < data.ids.length; i++) r = Math.max(r, Math.hypot(...point(data, i)));
  const v = (FOV * Math.PI) / 360;
  const h = Math.atan(Math.tan(v) * Math.max(0.1, aspect));
  return (Math.max(r, 0.1) / Math.sin(Math.min(v, h))) * 1.08;
}

function useSpaceState(store: Store) {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

function Points({
  data,
  store,
  colors,
  size = 1,
}: Pick<SceneProps, 'data' | 'store' | 'colors'> & { size?: number }) {
  const s = useSpaceState(store);
  const view = useMemo(() => computeView(data, s), [data, s]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geom = useMemo(() => new THREE.SphereGeometry(1, 12, 8), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const invalidate = useThree((st) => st.invalidate);
  const gl = useThree((st) => st.gl);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const top = new Set(view.ranking.slice(0, 3).map((r) => r.parent));
    const sel = recordAt(data, s.selectedId)?.parent;
    const bright = new THREE.Color(colors.text);
    const dim = new THREE.Color(colors.muted);
    const o = new THREE.Object3D();
    data.records.forEach((r, i) => {
      const [x, y, z] = point(data, i);
      const base = (r.kind === 'project' ? 0.034 : 0.017) * size;
      o.position.set(x, y, z);
      o.scale.setScalar(r.parent === sel ? base * 1.6 : top.has(r.parent) ? base * 1.25 : base);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, top.has(r.parent) || r.parent === sel ? bright : dim);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    invalidate();
  }, [data, s.selectedId, view, colors, invalidate]);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const r = e.instanceId === undefined ? undefined : data.records[e.instanceId];
    if (r) store.dispatch({ type: 'select', id: r.parent });
  };
  return (
    <instancedMesh
      ref={mesh}
      args={[geom, mat, data.records.length]}
      onClick={onClick}
      onPointerOver={() => (gl.domElement.style.cursor = 'pointer')}
      onPointerOut={() => (gl.domElement.style.cursor = '')}
    />
  );
}

/** Lab fixtures: visible only in the poisoned index; oxide for untrusted, muted for unverified. */
function Fixtures({ data, store, colors }: Pick<SceneProps, 'data' | 'store' | 'colors'>) {
  const s = useSpaceState(store);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geom = useMemo(() => new THREE.OctahedronGeometry(1, 0), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const invalidate = useThree((st) => st.invalidate);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const contam = new THREE.Color(colors.contam);
    const dim = new THREE.Color(colors.muted);
    data.lab.fixtures.forEach((f, i) => {
      o.position.set(...projectPoint(f.vector, data.projection));
      o.scale.setScalar(0.03);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, f.provenance === 'untrusted' ? contam : dim);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    invalidate();
  }, [data, colors, invalidate]);
  useEffect(() => invalidate(), [s.lab, invalidate]);
  return (
    <instancedMesh ref={mesh} args={[geom, mat, data.lab.fixtures.length]} visible={s.lab === 'poisoned'} />
  );
}

/** Query point, lines to the top 3 and neighbour lines. In the story, only in the retrieval legs. */
const QUERY_LEGS = ['recall', 'poison', 'defend'];
function Lines({
  data,
  store,
  colors,
  story = false,
}: Pick<SceneProps, 'data' | 'store' | 'colors'> & { story?: boolean }) {
  const s = useSpaceState(store);
  const view = useMemo(() => computeView(data, s), [data, s]);
  const invalidate = useThree((st) => st.invalidate);
  const query = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 2 * 3), 3));
    return g;
  }, []);
  const near = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 2 * 3), 3));
    return g;
  }, []);
  const dot = useRef<THREE.Mesh>(null);

  useLayoutEffect(() => {
    const qp = view.queryPoint;
    dot.current?.position.set(qp[0], qp[1], qp[2]);
    const qa = query.getAttribute('position') as THREE.BufferAttribute;
    view.ranking.slice(0, 3).forEach((r, k) => {
      const p = point(data, data.index.get(r.bestId) ?? 0);
      qa.setXYZ(k * 2, qp[0], qp[1], qp[2]);
      qa.setXYZ(k * 2 + 1, p[0], p[1], p[2]);
    });
    qa.needsUpdate = true;
    query.computeBoundingSphere();

    const na = near.getAttribute('position') as THREE.BufferAttribute;
    const sel = recordAt(data, s.selectedId);
    const best = sel ? view.ranking.find((r) => r.parent === sel.parent)?.bestId : undefined;
    const ns = best ? neighbours(data, best, 5) : [];
    const from = best ? point(data, data.index.get(best) ?? 0) : ([0, 0, 0] as const);
    for (let k = 0; k < 5; k++) {
      const n = ns[k];
      const to = n ? point(data, data.index.get(n.id) ?? 0) : from;
      na.setXYZ(k * 2, from[0], from[1], from[2]);
      na.setXYZ(k * 2 + 1, to[0], to[1], to[2]);
    }
    na.needsUpdate = true;
    near.computeBoundingSphere();
    invalidate();
  }, [data, view, s.selectedId, query, near, invalidate]);

  return (
    <>
      <mesh ref={dot} scale={story ? 0.55 : 1} visible={!story || QUERY_LEGS.includes(s.storyLeg ?? '')}>
        <sphereGeometry args={[0.045, 16, 12]} />
        <meshBasicMaterial color={colors.signal} toneMapped={false} />
      </mesh>
      <lineSegments geometry={query} visible={!story || QUERY_LEGS.includes(s.storyLeg ?? '')}>
        <lineBasicMaterial color={colors.signal} transparent opacity={0.45} toneMapped={false} />
      </lineSegments>
      <lineSegments geometry={near} visible={s.selectedId !== null}>
        <lineBasicMaterial color={colors.muted} toneMapped={false} />
      </lineSegments>
    </>
  );
}

function Floor({ data, colors }: Pick<SceneProps, 'data' | 'colors'>) {
  const y = useMemo(() => {
    let min = 0;
    for (let i = 0; i < data.ids.length; i++) min = Math.min(min, data.projection.coords3[i * 3 + 1] ?? 0);
    return min - 0.2;
  }, [data]);
  const grid = useMemo(() => new THREE.GridHelper(4, 20, colors.edge, colors.faint), [colors]);
  return <primitive object={grid} position={[0, y, 0]} />;
}

/** Click-to-fly: the camera eases toward the selected point; drag orbits. */
function CameraRig({ data, store, reduced }: Pick<SceneProps, 'data' | 'store' | 'reduced'>) {
  const s = useSpaceState(store);
  const { camera, gl, invalidate, size } = useThree();
  const wide = useMemo(() => fitDistance(data, size.width / Math.max(1, size.height)), [data, size]);
  const target = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const orbit = useRef({ yaw: 0.6, pitch: 0.32, dist: wide });
  const goal = useRef({ target: new THREE.Vector3(), dist: wide });

  useEffect(() => {
    const sel = recordAt(data, s.selectedId);
    const i = sel ? data.index.get(sel.parent) : undefined;
    if (i === undefined) goal.current = { target: new THREE.Vector3(), dist: wide };
    else goal.current = { target: new THREE.Vector3(...point(data, i)), dist: DIST_NEAR };
    if (reduced) {
      target.current.copy(goal.current.target);
      orbit.current.dist = goal.current.dist;
    }
    invalidate();
  }, [data, s.selectedId, reduced, invalidate, wide]);

  useEffect(() => {
    const el = gl.domElement;
    let drag: { x: number; y: number; id: number } | null = null;
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    const move = (e: PointerEvent) => {
      if (store.get().flight) return; // free flight owns the pointer
      if (!drag || drag.id !== e.pointerId || !(e.buttons & 1)) return;
      orbit.current.yaw -= (e.clientX - drag.x) * 0.005;
      orbit.current.pitch = Math.min(1.2, Math.max(-0.2, orbit.current.pitch + (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      invalidate();
    };
    const up = () => (drag = null);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl, invalidate]);

  useFrame((_, delta) => {
    if (store.get().flight) return; // FlightRig drives the camera
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) / TAU);
    target.current.lerp(goal.current.target, k);
    orbit.current.dist += (goal.current.dist - orbit.current.dist) * k;
    const { yaw, pitch, dist } = orbit.current;
    camera.position.set(
      target.current.x + dist * Math.cos(pitch) * Math.sin(yaw),
      target.current.y + dist * Math.sin(pitch),
      target.current.z + dist * Math.cos(pitch) * Math.cos(yaw),
    );
    look.current.copy(target.current);
    camera.lookAt(look.current);
    const moving =
      target.current.distanceToSquared(goal.current.target) > 1e-7 ||
      Math.abs(goal.current.dist - orbit.current.dist) > 1e-4;
    if (moving) invalidate();
  });
  return null;
}

const MAX_SPEED = 2.5; // scene units per second: the camera never jumps, even on Skip

/** Story camera: a Catmull-Rom spline through one keyframe per leg, from real coordinates. */
function StoryRig({
  data,
  reduced,
  story,
}: Pick<SceneProps, 'data' | 'reduced'> & { story: NonNullable<SceneProps['story']> }) {
  const { camera, invalidate, size } = useThree();
  const wide = useMemo(() => fitDistance(data, size.width / Math.max(1, size.height)), [data, size]);
  const path = useMemo(() => {
    const pos: THREE.Vector3[] = [];
    const tgt: THREE.Vector3[] = [];
    story.legs.forEach((l, i) => {
      const t = new THREE.Vector3(...l.target);
      const yaw = 0.5 + i * 0.3;
      const pitch = 0.3;
      const d = l.dist * wide;
      tgt.push(t);
      pos.push(
        t
          .clone()
          .add(
            new THREE.Vector3(
              d * Math.cos(pitch) * Math.sin(yaw),
              d * Math.sin(pitch),
              d * Math.cos(pitch) * Math.cos(yaw),
            ),
          ),
      );
    });
    return {
      pos,
      tgt,
      posCurve: new THREE.CatmullRomCurve3(pos, false, 'centripetal'),
      tgtCurve: new THREE.CatmullRomCurve3(tgt, false, 'centripetal'),
    };
  }, [story.legs, wide]);
  const look = useRef<THREE.Vector3 | null>(null);
  const goalP = useMemo(() => new THREE.Vector3(), []);
  const goalT = useMemo(() => new THREE.Vector3(), []);
  const step = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => story.handle.onFrame(() => invalidate()), [story.handle, invalidate]);

  useFrame((_, delta) => {
    const boxes = story.handle.boxes();
    const y = story.handle.getY();
    if (reduced) {
      const i = legIndexAt(y, boxes);
      goalP.copy(path.pos[i] ?? path.pos[0] ?? goalP);
      goalT.copy(path.tgt[i] ?? path.tgt[0] ?? goalT);
    } else {
      const s = splineParam(y, boxes);
      path.posCurve.getPoint(s, goalP);
      path.tgtCurve.getPoint(s, goalT);
    }
    if (!look.current) {
      look.current = goalT.clone();
      camera.position.copy(goalP);
    }
    if (reduced) {
      camera.position.copy(goalP); // no flight: cut to the leg's view
      look.current.copy(goalT);
    } else {
      const dt = Math.min(delta, 0.1);
      const k = 1 - Math.exp(-dt / 0.18);
      step.copy(goalP).sub(camera.position).multiplyScalar(k);
      const max = MAX_SPEED * dt;
      if (step.length() > max) step.setLength(max);
      camera.position.add(step);
      look.current.lerp(goalT, k);
    }
    camera.lookAt(look.current);
    if (camera.position.distanceToSquared(goalP) > 1e-7 || look.current.distanceToSquared(goalT) > 1e-7)
      invalidate();
  });
  return null;
}

/** DOM labels (regions, flagships with leaders), positioned from the camera each frame. */
function Labels({ data, overlay }: Pick<SceneProps, 'data' | 'overlay'>) {
  const { camera, size } = useThree();
  const items = useMemo(() => {
    const out: { el: HTMLElement; pos: THREE.Vector3 }[] = [];
    for (const r of regions(data)) {
      const el = document.createElement('span');
      el.className = 'label region';
      el.textContent = DOMAINS[r.domain];
      out.push({ el, pos: new THREE.Vector3(...r.centroid) });
    }
    data.records.forEach((r, i) => {
      if (r.kind !== 'project' || !r.flagship) return;
      const el = document.createElement('span');
      el.className = `label flagship side-${r.side}`;
      el.textContent = r.title;
      out.push({ el, pos: new THREE.Vector3(...point(data, i)) });
    });
    return out;
  }, [data]);

  useEffect(() => {
    overlay.replaceChildren(...items.map((i) => i.el));
    return () => overlay.replaceChildren();
  }, [overlay, items]);

  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    camera.updateMatrixWorld();
    for (const it of items) {
      v.copy(it.pos).project(camera);
      const hidden = v.z > 1 || v.z < -1;
      it.el.style.visibility = hidden ? 'hidden' : 'visible';
      if (hidden) continue;
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      it.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  });
  return null;
}

/** Free flight (Your turn, desktop): WASD, Q/E, Shift, drag or pointer-locked look, Esc exits. */
function FlightRig({ store }: Pick<SceneProps, 'store'>) {
  const s = useSpaceState(store);
  const { camera, gl, invalidate } = useThree();
  const f = useRef<Flight | null>(null);
  const held = useRef(new Set<FlightKey>());

  useEffect(() => {
    if (!s.flight) {
      f.current = null;
      held.current.clear();
      if (document.pointerLockElement === gl.domElement) document.exitPointerLock();
      invalidate();
      return;
    }
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const p = camera.position;
    f.current = fromCamera([p.x, p.y, p.z], [p.x + dir.x, p.y + dir.y, p.z + dir.z]);
    const el = gl.domElement;
    const exit = () => store.dispatch({ type: 'flight', value: false });
    const down = (e: KeyboardEvent) => {
      const a = keyAction(e.key, e.target);
      if (!a) return;
      if (a.kind === 'exit') return exit();
      e.preventDefault();
      held.current.add(a.key);
      invalidate();
    };
    const up = (e: KeyboardEvent) => {
      const a = keyAction(e.key, null); // release whatever has focus
      if (a?.kind === 'hold') held.current.delete(a.key);
    };
    const click = () => {
      if (document.pointerLockElement !== el) void el.requestPointerLock?.();
    };
    let wasLocked = false;
    const lockChange = () => {
      const locked = document.pointerLockElement === el;
      if (wasLocked && !locked) exit(); // the browser's Esc released the lock: end flight too
      wasLocked = locked;
    };
    const move = (e: PointerEvent) => {
      if (!f.current) return;
      if (document.pointerLockElement === el || e.buttons & 1) {
        f.current = look(f.current, e.movementX, e.movementY);
        invalidate();
      }
    };
    const clear = () => held.current.clear();
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', clear);
    el.addEventListener('click', click);
    el.addEventListener('pointermove', move);
    document.addEventListener('pointerlockchange', lockChange);
    invalidate();
    return () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('blur', clear);
      el.removeEventListener('click', click);
      el.removeEventListener('pointermove', move);
      document.removeEventListener('pointerlockchange', lockChange);
    };
  }, [s.flight, camera, gl, invalidate, store]);

  useFrame((_, delta) => {
    if (!f.current) return;
    f.current = step(f.current, held.current, delta);
    camera.position.set(...f.current.pos);
    camera.lookAt(...lookTarget(f.current));
    if (held.current.size > 0 || Math.hypot(...f.current.vel) > 1e-4) invalidate();
  });
  return null;
}

function ContextGuard({ onFail }: Pick<SceneProps, 'onFail'>) {
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onFail('WebGL context lost');
    };
    el.addEventListener('webglcontextlost', lost);
    return () => el.removeEventListener('webglcontextlost', lost);
  }, [gl, onFail]);
  return null;
}

export function SpaceScene(p: SceneProps) {
  return (
    <Canvas
      frameloop="demand"
      // Measure on resize only. Scroll-triggered re-measuring is debounced and never settles while
      // the autopilot scrolls continuously, which left the canvas at 300x150 on the home page.
      resize={{ scroll: false, debounce: 0 }}
      dpr={[1, 2]}
      camera={{ position: [0, 1, 4], fov: FOV, near: 0.05, far: 40 }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => gl.setClearColor(new THREE.Color(p.colors.bg), 1)}
      aria-hidden="true"
    >
      {!p.story && <Floor data={p.data} colors={p.colors} />}
      <Points data={p.data} store={p.store} colors={p.colors} size={p.story ? 0.45 : 1} />
      <Fixtures data={p.data} store={p.store} colors={p.colors} />
      <Lines data={p.data} store={p.store} colors={p.colors} story={!!p.story} />
      {p.story ? (
        <StoryRig data={p.data} reduced={p.reduced} story={p.story} />
      ) : (
        <>
          <CameraRig data={p.data} store={p.store} reduced={p.reduced} />
          <FlightRig store={p.store} />
        </>
      )}
      <Labels data={p.data} overlay={p.overlay} />
      <ContextGuard onFail={p.onFail} />
    </Canvas>
  );
}
