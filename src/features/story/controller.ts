// Autoscroll controller (archive/technical-dots.md §6.1): scroll position is story progress; the autopilot only
// advances it with scrollTo. Wheel and touch are never intercepted: any input holds the autopilot,
// which resumes after ~4 s idle unless the visitor pressed Pause. Leg changes set the URL hash.
import { legIndexAt, legSpeed, pilot, type LegBox, type Pilot } from './progress';

export interface StoryHandle {
  boxes(): LegBox[];
  getY(): number;
  onFrame(fn: () => void): void;
}

export interface StoryOptions {
  seconds: number;
  reduced: boolean;
  onLeg: (id: string, index: number) => void;
  onMode?: (p: Pilot) => void;
}

const LEG_HASH = /^#leg-([a-z0-9-]{1,64})$/;

export function mountStory(root: HTMLElement, controls: HTMLElement, opts: StoryOptions): StoryHandle {
  const sections = [...root.querySelectorAll<HTMLElement>('[data-leg]')];
  // Legs start exactly at the top of the viewport, so native #leg- jumps agree with the autopilot.
  document.documentElement.style.scrollPaddingTop = '0px';
  const ids = sections.map((s) => s.dataset.leg ?? '');
  const weights = sections.map((s) => Number(s.dataset.weight) || 0);
  sections.forEach((s, i) => s.style.setProperty('--w', String(weights[i] ?? 0)));
  const pauseBtn = controls.querySelector<HTMLButtonElement>('[data-pause]');
  const skipBtn = controls.querySelector<HTMLButtonElement>('[data-skip]');
  const legName = controls.querySelector<HTMLElement>('[data-leg-name]');
  const caps = [...root.querySelectorAll<HTMLElement>('[data-cap]')];
  const ticks = [...controls.querySelectorAll<HTMLElement>('[data-tick]')];
  const fill = controls.querySelector<HTMLElement>('[data-progress]');
  const timeEl = controls.querySelector<HTMLElement>('[data-time]');
  const frameFns: (() => void)[] = [];

  let y = window.scrollY;
  let state: Pilot = { mode: opts.reduced ? 'off' : 'playing', idleMs: 0 };
  let leg = -1;
  let boxes: LegBox[] = [];
  // A deep-linked leg stays in view while content above it loads and changes height,
  // until the visitor moves.
  let pinned: string | null = null;
  const measure = () => {
    boxes = sections.map((s) => ({
      id: s.dataset.leg ?? '',
      top: s.getBoundingClientRect().top + window.scrollY,
      height: s.offsetHeight,
    }));
    const b = pinned ? boxes[ids.indexOf(pinned)] : undefined;
    if (b && Math.abs(window.scrollY - b.top) > 1) {
      y = b.top;
      window.scrollTo({ top: b.top, behavior: 'instant' });
    }
    if (leg >= 0) {
      leg = -1; // positions moved: recompute the current leg
      check();
    }
  };

  const setMode = (next: Pilot) => {
    if (next.mode === state.mode && next.idleMs === state.idleMs) return;
    const changed = next.mode !== state.mode;
    state = next;
    if (changed) {
      const playing = state.mode === 'playing' || state.mode === 'held';
      if (pauseBtn) {
        pauseBtn.textContent = playing ? 'Pause' : 'Play';
        pauseBtn.setAttribute('aria-pressed', String(!playing));
        pauseBtn.hidden = state.mode === 'off';
      }
      if (skipBtn) skipBtn.hidden = state.mode === 'off' && leg === ids.length - 1;
      root.dataset.autopilot = state.mode;
      opts.onMode?.(state);
    }
  };

  const goTo = (id: string, behaviour: 'push' | 'replace' | 'none') => {
    const i = ids.indexOf(id);
    const b = boxes[i];
    if (!b) return;
    y = b.top;
    window.scrollTo({ top: b.top, behavior: 'instant' });
    if (behaviour !== 'none') {
      const url = `${location.pathname}${location.search}#leg-${id}`;
      if (behaviour === 'push') history.pushState(null, '', url);
      else history.replaceState(null, '', url);
    }
    check();
  };

  const check = () => {
    const i = legIndexAt(window.scrollY, boxes);
    if (i === leg) return;
    leg = i;
    const id = ids[i] ?? '';
    sections.forEach((s, k) => s.classList.toggle('on', k === i));
    caps.forEach((c) => c.classList.toggle('on', c.dataset.cap === id));
    ticks.forEach((t) => {
      const on = t.dataset.tick === id;
      t.classList.toggle('on', on);
      if (on) t.setAttribute('aria-current', 'step');
      else t.removeAttribute('aria-current');
    });
    if (legName) legName.textContent = `${i + 1} of ${ids.length}`;
    // The first leg keeps the plain URL: a #leg- hash set during load makes the browser jump to it.
    const hash = i === 0 ? '' : `#leg-${id}`;
    if (hash !== location.hash)
      history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
    if (i === ids.length - 1) setMode(pilot(state, { type: 'end' }));
    if (skipBtn) skipBtn.hidden = i === ids.length - 1;
    opts.onLeg(id, i);
  };

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(root);
  ro.observe(document.body);
  void document.fonts?.ready.then(measure);

  // Any visitor input holds the autopilot (never prevented: native scrolling always works).
  const input = (e: Event) => {
    if (e.target instanceof Node && controls.contains(e.target)) return;
    pinned = null;
    setMode(pilot(state, { type: 'input' }));
  };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
    addEventListener(ev, input, { passive: true });
  }
  pauseBtn?.addEventListener('click', () => {
    if (state.mode === 'paused') pinned = null;
    setMode(pilot(state, { type: state.mode === 'paused' ? 'play' : 'pause' }));
  });
  skipBtn?.addEventListener('click', () => {
    pinned = ids[ids.length - 1] ?? null;
    setMode(pilot(state, { type: 'end' }));
    goTo(ids[ids.length - 1] ?? '', 'push');
  });
  const fromHash = (behaviour: 'none' | 'replace') => {
    const m = LEG_HASH.exec(location.hash);
    const id = m?.[1];
    if (id && ids.includes(id)) {
      if (state.mode !== 'off') setMode(pilot(state, { type: 'pause' }));
      pinned = id;
      goTo(id, behaviour);
      return true;
    }
    return false;
  };
  // Replay: back to leg 1 and play again (reduced motion: back to leg 1 only).
  root.querySelector<HTMLButtonElement>('[data-replay]')?.addEventListener('click', () => {
    pinned = null;
    goTo(ids[0] ?? '', 'push');
    if (!opts.reduced) setMode(pilot(state, { type: 'restart' }));
  });

  // Back/forward and in-page #leg- links: act after the browser's own fragment scroll.
  const onNav = () =>
    requestAnimationFrame(() => {
      if (!fromHash('none')) goTo(ids[0] ?? '', 'none');
    });
  addEventListener('popstate', onNav);
  addEventListener('hashchange', onNav);
  // Elapsed story time and the progress line follow the scroll position.
  const total = weights.slice(0, -1).reduce((a, b) => a + b, 0) || 1;
  let shownSecond = -1;
  const progress = () => {
    const i = legIndexAt(window.scrollY, boxes);
    const b = boxes[i];
    const f = b && b.height > 0 ? Math.min(1, Math.max(0, (window.scrollY - b.top) / b.height)) : 0;
    const t = Math.min(total, weights.slice(0, i).reduce((a, w) => a + w, 0) + f * (weights[i] ?? 0));
    if (fill) fill.style.transform = `scaleX(${(t / total).toFixed(4)})`;
    const sec = Math.floor(t);
    if (timeEl && sec !== shownSecond) {
      shownSecond = sec;
      timeEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    }
  };
  addEventListener(
    'scroll',
    () => {
      check();
      progress();
      frameFns.forEach((f) => f());
    },
    { passive: true },
  );

  // Deep link: open that leg, paused (the visitor asked for it). Otherwise start at the top.
  if (!fromHash('none')) check();
  progress();

  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(100, now - last);
    last = now;
    setMode(pilot(state, { type: 'tick', dt }));
    if (state.mode === 'playing') {
      if (Math.abs(window.scrollY - y) > 2) y = window.scrollY; // the visitor moved; continue from there
      const end = boxes[boxes.length - 1]?.top ?? 0;
      y = Math.min(end, y + (legSpeed(boxes, weights, legIndexAt(y, boxes)) * dt) / 1000);
      window.scrollTo({ top: y, behavior: 'instant' });
      if (y >= end) {
        check();
        setMode(pilot(state, { type: 'end' }));
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  setMode({ ...state, idleMs: 1 }); // sync the controls' labels
  setMode({ ...state, idleMs: 0 });
  if (pauseBtn) {
    const playing = state.mode === 'playing';
    pauseBtn.textContent = playing ? 'Pause' : 'Play';
    pauseBtn.hidden = state.mode === 'off';
  }
  root.dataset.autopilot = state.mode;

  return {
    boxes: () => boxes,
    getY: () => window.scrollY,
    onFrame: (fn) => frameFns.push(fn),
  };
}
