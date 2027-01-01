/**
 * /fly (spec §5.3): pick a world, watch it download, fly it. Mouse-look (pointer lock, or drag),
 * WASD/arrows to move, Space/Shift (or E/Q) up and down, N or "Next project" glides to the next
 * screen, Enter or a click on a screen opens its write-up. Touch: drag to look, the left stick to
 * move, tap a screen. Reduced motion: no inertia, glides become cuts. Without WebGL2, or when a
 * phone cannot hold the frame rate, the stills stay and a note says why.
 */
import { mountDrawer } from '../film/drawer';
import {
  glideAt,
  look,
  poseToAngles,
  step,
  type FlyLimits,
  type FlyState,
  type Pose,
  type Vec3,
} from './controls';

const GLIDE_S = 2.2;
const SENS = 0.0022;
const SPEED = 7;

export function canWebGL2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Median frame time over `n` frames (ms). */
export function probe(n = 40): Promise<number> {
  return new Promise((done) => {
    const t: number[] = [];
    let last = performance.now();
    const tick = (now: number) => {
      t.push(now - last);
      last = now;
      if (t.length < n) requestAnimationFrame(tick);
      else done(t.sort((a, b) => a - b)[Math.floor(n / 2)] ?? 0);
    };
    requestAnimationFrame(tick);
  });
}

export function mountFly(): void {
  const root = document.querySelector<HTMLElement>('[data-fly]');
  const picker = root?.querySelector<HTMLElement>('[data-fly-picker]');
  const stage = root?.querySelector<HTMLElement>('[data-fly-stage]');
  const canvas = root?.querySelector<HTMLCanvasElement>('[data-fly-canvas]');
  const note = root?.querySelector<HTMLElement>('[data-fly-note]');
  if (!root || !picker || !stage || !canvas || !note) return;
  const html = document.documentElement;
  if (!canWebGL2()) {
    note.textContent =
      'This browser cannot draw the live worlds (it needs WebGL 2). Here they are as stills.';
    note.hidden = false;
    html.dataset.fly = 'off';
    return;
  }
  html.dataset.fly = 'pick';
  picker.hidden = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const drawer = mountDrawer();
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s);
  const bar = q<HTMLElement>('[data-fly-progress]');
  const barFill = q<HTMLElement>('[data-fly-progress] i');
  const status = q<HTMLElement>('[data-fly-status]');
  const next = q<HTMLButtonElement>('[data-fly-next]');
  const back = q<HTMLButtonElement>('[data-fly-back]');
  const openBtn = q<HTMLButtonElement>('[data-fly-open]');
  const stick = q<HTMLElement>('[data-fly-stick]');
  const knob = q<HTMLElement>('[data-fly-stick] i');

  let stop: (() => void) | null = null;

  const start = async (act: number, name: string, opener: HTMLElement) => {
    picker.hidden = true;
    stage.hidden = false;
    html.dataset.fly = 'loading';
    if (bar) bar.hidden = false;
    if (status) status.textContent = `Loading ${name}…`;
    const { loadWorld } = await import('./world');
    let world;
    try {
      world = await loadWorld(canvas, act, (p) => {
        if (barFill) barFill.style.transform = `scaleX(${p})`;
        bar?.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      });
    } catch {
      if (status) status.textContent = `${name} could not load. Try again, or see the stills below.`;
      html.dataset.fly = 'pick';
      picker.hidden = false;
      stage.hidden = true;
      return;
    }
    if (bar) bar.hidden = true;
    html.dataset.fly = 'on';
    const { renderer, scene, camera, info } = world;
    const holds = info.poses.slice(1);
    const poseOf = (i: number): Pose => {
      const p = info.poses[i] ?? info.poses[0];
      if (!p) return { pos: [0, 2, 0], yaw: 0, pitch: 0 };
      return { pos: p.pos, ...poseToAngles(p.pos, p.look), fov: p.fov };
    };
    const pts = info.poses.map((p) => p.pos);
    const lo = (i: number) => Math.min(...pts.map((p) => p[i] ?? 0));
    const hi = (i: number) => Math.max(...pts.map((p) => p[i] ?? 0));
    const lim: FlyLimits = {
      speed: SPEED,
      accel: 6,
      min: [lo(0) - 40, Math.max(0.6, lo(1) - 1.5), lo(2) - 40],
      max: [hi(0) + 40, hi(1) + 25, hi(2) + 40],
      inertia: !reduce,
    };
    const p0 = poseOf(0);
    let s: FlyState = { pos: p0.pos, yaw: p0.yaw, pitch: p0.pitch, vel: [0, 0, 0] };
    let station = -1;
    let glide: { from: Pose; to: Pose; t: number } | null = null;
    const keys = new Set<string>();
    const stickV = { x: 0, y: 0 };
    let hover: string | null = null;
    const ptr = { x: 0, y: 0 };
    if (status) status.textContent = `${name}. ${holds.length} projects here.`;

    // Geometry and lighting are static. Keep input sampling at display cadence,
    // but submit the world only when the view or a screen highlight changes.
    let dirty = true;
    let width = -1,
      height = -1;
    const size = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w === width && h === height) return;
      width = w;
      height = h;
      dirty = true;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(stage);

    const goNext = () => {
      station = (station + 1) % holds.length;
      const to = poseOf(station + 1);
      const from: Pose = { pos: s.pos, yaw: s.yaw, pitch: s.pitch, fov: camera.fov };
      if (reduce) {
        s = { ...s, pos: to.pos, yaw: to.yaw, pitch: to.pitch, vel: [0, 0, 0] };
        if (to.fov) camera.fov = to.fov;
        camera.updateProjectionMatrix();
      } else glide = { from, to, t: 0 };
      const id = holds[station]?.id;
      if (status && id) status.textContent = `Project ${station + 1} of ${holds.length}.`;
      if (openBtn && id) {
        openBtn.hidden = false;
        openBtn.dataset.id = id;
      }
    };
    const openScreen = (id: string, from: HTMLElement) => {
      if (document.pointerLockElement) document.exitPointerLock();
      drawer?.open(id, from);
    };

    const onKey = (e: KeyboardEvent) => {
      if (drawer?.isOpen()) return;
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') {
        if (k === 'n') {
          goNext();
          return;
        }
        if (k === 'enter' && e.target === canvas) {
          // The screen under the pointer, else the one in the middle of the view, else the current project.
          const id = hover ?? world.pick(0, 0) ?? (station >= 0 ? holds[station]?.id : undefined);
          if (id) {
            e.preventDefault(); // else this Enter also activates the drawer's Close button
            openScreen(id, canvas);
          }
          return;
        }
        if (
          [
            'w',
            'a',
            's',
            'd',
            'q',
            'e',
            ' ',
            'shift',
            'arrowup',
            'arrowdown',
            'arrowleft',
            'arrowright',
          ].includes(k)
        ) {
          if (e.target === canvas || document.pointerLockElement) e.preventDefault();
          keys.add(k);
          glide = null;
        }
      } else keys.delete(k);
    };
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);

    // Look: pointer lock on click (desktop), drag otherwise (trackpads, touch).
    let drag: { id: number; x: number; y: number; moved: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !document.pointerLockElement && !touch) {
        if (hover) openScreen(hover, canvas);
        else canvas.requestPointerLock?.();
        return;
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (document.pointerLockElement === canvas) {
        s = look(s, e.movementX, e.movementY, SENS);
        glide = null;
        ptr.x = ptr.y = 0;
        return;
      }
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        drag.x = e.clientX;
        drag.y = e.clientY;
        s = look(s, dx, dy, SENS * 1.6);
        glide = null;
      }
    };
    // A tap opens the screen under the finger (a touch has no hover to go by). It opens on the
    // tap's click, not on pointerup: the click that follows a tap would otherwise land on the
    // just-opened drawer's backdrop and close it.
    let tapped = false;
    const onUp = (e: PointerEvent) => {
      tapped = !!drag && drag.id === e.pointerId && drag.moved < 8;
      drag = null;
    };
    const onClick = (e: MouseEvent) => {
      if (!tapped) return;
      tapped = false;
      const r = canvas.getBoundingClientRect();
      const id = world.pick(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      if (id) openScreen(id, canvas);
    };
    // Everything this world listens to goes when it does (Back to the worlds, then another world).
    const live = new AbortController();
    const own = { signal: live.signal };
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        dirty = true;
      },
      own,
    );
    canvas.addEventListener('pointerdown', onDown, own);
    canvas.addEventListener('pointermove', onMove, own);
    canvas.addEventListener('pointerup', onUp, own);
    canvas.addEventListener('click', onClick, own);

    // Touch stick: the left thumb moves.
    let stickId: number | null = null;
    const stickMove = (e: PointerEvent) => {
      if (!stick || e.pointerId !== stickId) return;
      const r = stick.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      stickV.x = x;
      stickV.y = -y;
      glide = null;
      if (knob) knob.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
    };
    const stickEnd = () => {
      stickId = null;
      stickV.x = stickV.y = 0;
      if (knob) knob.style.transform = '';
    };
    stick?.addEventListener(
      'pointerdown',
      (e) => {
        stickId = e.pointerId;
        stick.setPointerCapture(e.pointerId);
        stickMove(e);
      },
      own,
    );
    stick?.addEventListener('pointermove', stickMove, own);
    stick?.addEventListener('pointerup', stickEnd, own);
    stick?.addEventListener('pointercancel', stickEnd, own);
    if (stick) stick.hidden = !touch;

    const onNext = () => goNext();
    const onOpen = () => {
      const id = openBtn?.dataset.id;
      if (id && openBtn) openScreen(id, openBtn);
    };
    next?.addEventListener('click', onNext);
    openBtn?.addEventListener('click', onOpen);

    const lastView = camera.matrixWorld.clone();
    let lastFov = camera.fov;
    let pointerX = NaN,
      pointerY = NaN;
    scene.updateMatrixWorld();
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!drawer?.isOpen()) {
        if (glide) {
          glide.t += dt / GLIDE_S;
          const g = glideAt(glide.from, glide.to, glide.t);
          s = { ...s, pos: g.pos, yaw: g.yaw, pitch: g.pitch, vel: [0, 0, 0] };
          if (g.fov && g.fov !== camera.fov) {
            camera.fov = g.fov;
            camera.updateProjectionMatrix();
          }
          if (glide.t >= 1) glide = null;
        } else {
          const has = (...k: string[]) => k.some((x) => keys.has(x));
          const input = {
            forward: (has('w', 'arrowup') ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0) + stickV.y,
            right: (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0) + stickV.x,
            up: (has(' ', 'e') ? 1 : 0) - (has('shift', 'q') ? 1 : 0),
          };
          s = step(s, input, dt, lim);
        }
      }
      camera.position.set(...(s.pos as [number, number, number]));
      camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
      camera.updateMatrixWorld();
      dirty ||= !camera.matrixWorld.equals(lastView) || camera.fov !== lastFov;
      if (dirty || ptr.x !== pointerX || ptr.y !== pointerY) {
        pointerX = ptr.x;
        pointerY = ptr.y;
        const h = world.pick(ptr.x, ptr.y);
        if (h !== hover) {
          hover = h;
          canvas.style.cursor = h ? 'pointer' : '';
          canvas.dataset.hover = h ?? '';
          world.highlight(h);
          dirty = true;
        }
      }
      if (dirty) {
        renderer.render(scene, camera);
        lastView.copy(camera.matrixWorld);
        lastFov = camera.fov;
        dirty = false;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    canvas.focus();

    stop = () => {
      live.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('keydown', onKey);
      removeEventListener('keyup', onKey);
      next?.removeEventListener('click', onNext);
      openBtn?.removeEventListener('click', onOpen);
      world.dispose();
      stage.hidden = true;
      picker.hidden = false;
      if (openBtn) openBtn.hidden = true;
      html.dataset.fly = 'pick';
      opener.focus();
      stop = null;
    };

    // Phones: keep touch flight only if the device holds the frame rate (spec §5.7).
    if (touch) {
      const ms = await probe();
      if (ms > 40) {
        note.textContent = 'This device struggles to draw the live world smoothly, so here are the stills.';
        note.hidden = false;
        stop?.();
        return;
      }
    }
  };

  root
    .querySelectorAll<HTMLButtonElement>('[data-world]')
    .forEach((b) =>
      b.addEventListener('click', () => void start(Number(b.dataset.world), b.dataset.name ?? '', b)),
    );
  back?.addEventListener('click', () => stop?.());
}

export type { Vec3 };
