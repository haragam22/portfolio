/**
 * The film on the home (spec §5.2): scroll scrubs three per-act videos on one clock; the screen
 * outline, hotspot and brief card follow the frame that is actually drawn. Port of the approved
 * prototype (.superpowers/film/film-scroll.html) onto the pure modules beside this file.
 */
import film from '../../data/film.json';
import { FILM_CUES } from '../../lib/film';
import { activeBeat, focusAmount, globalBeats, snapTarget } from './beats';
import { buildClock, frameAt } from './clock';
import { mountDrawer, type Drawer } from './drawer';
import { frameRect, placeCard, type Box } from './layout';
import { INTRO, buildTable, timeAt, unitAt } from './table';
import { easeToward, frameTime, sameFrame } from './smooth';
import { mountSound, soundAnswered } from './soundSwitch';
import { askSound } from './gate';
import { createProgress, fetchWhole, stopOnLeave } from './preload';
import { sample } from './track';

const PER_UNIT = 55; // vh of scroll per scroll unit
const HOLD = 0.15; // s a hotspot keeps its last good position across a missing frame
const SVG = 'http://www.w3.org/2000/svg';
const FPS = film.fps;

interface Tracks {
  quads: Record<string, number[][]>;
  boxes: Record<string, number[][]>;
}
export interface Info {
  title: string;
  line: string;
  kind: string;
  href: string | null;
}
interface Hot {
  key: string;
  id: string;
  act: number;
  el: HTMLElement;
  poly: SVGPolygonElement;
  wasOn: boolean;
  hover: boolean;
  last: { t: number; q: number[] | null; bx: number[] } | null;
}

/** Who gets the film: motion allowed and a wide screen with a fine pointer (phones: F3b). */
export function canFilm(): boolean {
  return (
    !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    matchMedia('(min-width: 900px) and (pointer: fine)').matches
  );
}

export function info(id: string): Info {
  const art = document.querySelector<HTMLElement>(`[data-project="${CSS.escape(id)}"]`);
  const link = art?.querySelector<HTMLAnchorElement>('a[href^="/work/"]');
  return {
    title: art?.querySelector('h3')?.textContent?.trim() ?? id,
    line: art?.querySelector('.line')?.textContent?.trim() ?? '',
    kind: art?.querySelector('.label')?.textContent?.trim() ?? '',
    href: link?.getAttribute('href') ?? null,
  };
}

/** A link to the write-up for written projects (JS opens the drawer), a button for the rest. */
export function opener(id: string, i: Info, drawer: Drawer, cls: string, label: string): HTMLElement {
  let el: HTMLAnchorElement | HTMLButtonElement;
  if (i.href) {
    el = document.createElement('a');
    el.href = i.href;
  } else {
    el = document.createElement('button');
    el.type = 'button';
  }
  el.className = cls;
  el.textContent = label;
  el.addEventListener('click', (e) => {
    if (e instanceof MouseEvent && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0))
      return;
    e.preventDefault();
    drawer.open(id, el);
  });
  return el;
}

export function mountFilm(): void {
  const root = document.documentElement;
  const q = <T extends Element>(s: string) => document.querySelector<T>(s);
  const filmRoot = q<HTMLElement>('[data-film-root]');
  const stage = q<HTMLElement>('[data-stage]');
  const overlay = q<HTMLElement>('[data-overlay]');
  const track = q<HTMLElement>('[data-track]');
  const frameEl = q<HTMLElement>('[data-frame]');
  const ambient = q<HTMLCanvasElement>('[data-ambient]');
  const amb = ambient?.getContext('2d') ?? null;
  // The ambient glow: the frame drawn into a tiny canvas (scaling it up blurs it), dimmed in place.
  const dim = getComputedStyle(document.documentElement).getPropertyValue('--bars').trim();
  const drawAmbient = (v: HTMLVideoElement) => {
    if (!amb || !ambient) return;
    amb.drawImage(v, 0, 0, ambient.width, ambient.height);
    if (!dim) return;
    amb.globalAlpha = 0.32; // about the old brightness(0.68), in the canvas instead of a CSS filter
    amb.fillStyle = dim;
    amb.fillRect(0, 0, ambient.width, ambient.height);
    amb.globalAlpha = 1;
  };
  const svg = q<SVGSVGElement>('[data-outline]');
  const hotsEl = q<HTMLElement>('[data-hots]');
  const brief = q<HTMLElement>('[data-brief]');
  const skip = q<HTMLAnchorElement>('[data-skip-film]');
  const waitImg = q<HTMLImageElement>('[data-film-wait]');
  const loadingEl = q<HTMLElement>('[data-film-loading]');
  const drawer = mountDrawer();
  if (!filmRoot || !stage || !overlay || !track || !frameEl || !svg || !hotsEl || !brief || !skip || !drawer)
    return;
  if (!canFilm()) {
    root.dataset.film = 'off';
    return;
  }

  const clock = buildClock(
    film.acts.map((a) => a.duration),
    film.xf,
  );
  const beats = globalBeats(film, clock);
  const start = (k: number) => clock.starts[k] ?? 0;
  const credits0 = start(2) + (796 - 1) / FPS;
  const table = buildTable(beats, clock.total, credits0);
  const units = table.units;
  const tracks: (Tracks | undefined)[] = [];
  const shown: (number | undefined)[] = [];
  let failed = false;
  let started = false,
    finished = false;
  let drawnAct = 1;
  let raf = 0;
  let soundScene: (scene: string) => void = () => undefined;

  // Videos: Act I now, the others once it can play. Only ever seeked, never played.
  const videos = film.acts.map((a) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = a.n === 1 ? 'auto' : 'none';
    v.poster = `${a.poster}-1280.webp`;
    v.dataset.actVideo = String(a.n);
    v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1;
    v.addEventListener('seeked', () => {
      shown[a.n] = v.currentTime;
      if (a.n === drawnAct) drawAmbient(v);
    });
    v.addEventListener('loadeddata', () => (shown[a.n] ??= v.currentTime));
    frameEl.append(v);
    return v;
  });
  const bytes = createProgress(film.acts.map((x) => x.src));
  const leaving = stopOnLeave(() => {
    load(1);
    if (!more) return; // Acts II and III were not wanted yet; loadMore asks when they are
    load(2);
    load(3);
  });
  const load = (n: number) => {
    const a = film.acts[n - 1];
    const v = videos[n - 1];
    if (failed || !a || !v) return;
    // The whole act in memory, as in the approved prototype: a scroll seek never waits on the network.
    const signal = leaving();
    if (!v.src)
      fetchWhole(a.src, (l, t) => bytes.update(a.src, l, t), signal)
        .then((b) => {
          if (failed) return;
          v.preload = 'auto';
          v.src = URL.createObjectURL(b);
        })
        .catch(() => (n === 1 && !signal.aborted ? fail() : undefined));
    fetch(a.tracks)
      .then((r) => (r.ok ? (r.json() as Promise<Tracks>) : Promise.reject(new Error(String(r.status)))))
      .then((t) => (tracks[n] = t))
      .catch(() => undefined); // no tracks: the film plays without outlines for that act
  };
  const fail = () => {
    if (failed) return;
    failed = true;
    cancelAnimationFrame(raf);
    for (const v of videos) {
      v.removeAttribute('src');
      v.remove();
    }
    hotsEl.replaceChildren();
    svg.replaceChildren();
    filmRoot.hidden = true;
    track.hidden = true;
    skip.hidden = true;
    root.dataset.film = 'off';
  };
  // A blob copy the engine cannot play (some WebKit builds) falls back to streaming the file;
  // only if Act I cannot play at all does the page drop to the stills.
  videos.forEach((v, i) => {
    const a = film.acts[i];
    v.addEventListener('error', () => {
      if (a && v.src.startsWith('blob:')) {
        URL.revokeObjectURL(v.src);
        v.src = a.src;
      } else if (i === 0) fail();
    });
  });
  videos[0]?.addEventListener('loadeddata', () => {
    if (videos[0]) drawAmbient(videos[0]);
  });
  // Acts II and III (≈ 16 MB) go into memory as soon as Act I can show a frame (owner 2026-12-13:
  // everything preloaded), or at the first scroll if that comes sooner.
  let more = false;
  const loadMore = () => {
    if (more) return;
    more = true;
    load(2);
    load(3);
  };
  addEventListener('scroll', loadMore, { passive: true, once: true });
  videos[0]?.addEventListener('loadeddata', loadMore, { once: true });
  load(1);
  // First visit: ask about sound while all three acts download behind the question.
  if (!soundAnswered()) {
    loadMore();
    void askSound(() => bytes.fraction());
  }

  // Hotspots: one per screen and artifact, a link for written projects.
  const infos = new Map(beats.map((b) => [b.id, info(b.id)]));
  const infoOf = (id: string): Info => infos.get(id) ?? { title: id, line: '', kind: '', href: null };
  const hots: Hot[] = [];
  film.acts.forEach((a) => {
    for (const b of a.beats)
      for (const what of ['screen', 'artifact']) {
        const key = `${b.id}:${what}`;
        const i = infoOf(b.id);
        const el = opener(b.id, i, drawer, 'hot', `Open the write-up: ${i.title}`);
        el.dataset.hot = key;
        el.setAttribute(
          'aria-label',
          `Open the write-up: ${i.title}${what === 'screen' ? '' : ' (the artifact)'}`,
        );
        el.hidden = true;
        const poly = document.createElementNS(SVG, 'polygon');
        poly.dataset.key = key;
        svg.append(poly);
        const h: Hot = { key, id: b.id, act: a.n, el, poly, wasOn: false, hover: false, last: null };
        el.addEventListener('pointerenter', () => (h.hover = true));
        el.addEventListener('pointerleave', () => (h.hover = false));
        hotsEl.append(el);
        hots.push(h);
      }
  });

  // Brief card.
  const part = (s: string) => brief.querySelector<HTMLElement>(s) ?? document.createElement('span');
  const bKind = part('[data-brief-kind]');
  const bTitle = part('[data-brief-title]');
  const bLine = part('[data-brief-line]');
  const bSlot = part('[data-brief-slot]');
  let cur: string | null = null;
  const showBrief = (id: string) => {
    const i = infoOf(id);
    bKind.textContent = i.kind;
    bTitle.textContent = i.title;
    bLine.textContent = i.line;
    const read = opener(id, i, drawer, 'btn', 'Read the write-up');
    read.dataset.read = '';
    bSlot.replaceChildren(read);
  };

  // Layout: frame in the band, scroll length from the clock.
  let vw = 0;
  let vh = 0;
  let range = 1;
  const layout = () => {
    vw = root.clientWidth; // the stage's width: the viewport less any scrollbar
    vh = innerHeight;
    const base = frameRect(vw, vh, 0);
    Object.assign(frameEl.style, {
      left: `${base.left}px`,
      top: `${base.top}px`,
      width: `${base.width}px`,
      height: `${base.height}px`,
    });
    if (ambient)
      Object.assign(ambient.style, {
        left: `${base.left}px`,
        top: `${base.top}px`,
        width: `${base.width}px`,
        height: `${base.height}px`,
      });
    root.style.setProperty('--film-bar', `${base.top}px`);
    svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    range = (units * PER_UNIT * vh) / 100;
    const top = track.getBoundingClientRect().top + scrollY;
    track.style.height = `${Math.max(0, range + vh - top)}px`;
  };
  const unitNow = () => Math.min(1, Math.max(0, scrollY / range)) * units;
  const scrollToUnit = (u: number) => scrollTo({ top: (u / units) * range, behavior: 'smooth' });

  // Chapters, skip link, snap.
  const chapters = [...document.querySelectorAll<HTMLButtonElement>('[data-chapter]')];
  let currentChapter: string | undefined;
  for (const b of chapters)
    b.addEventListener('click', () => {
      loadMore();
      const beat = beats.find((x) => x.id === b.dataset.chapter);
      if (beat) scrollToUnit(unitAt(table, (beat.focus[0] + beat.focus[1]) / 2));
    });
  // "Experience the film" on the title card: the same scroll, moved just past the title into Act I.
  q('[data-enter-film]')?.addEventListener('click', (e) => {
    if (failed) return; // no film: the link goes to the stills
    e.preventDefault();
    loadMore();
    scrollToUnit(INTRO + 1);
  });
  const toCredits = (e: Event) => {
    e.preventDefault();
    const h = q<HTMLElement>('#credits-h');
    h?.scrollIntoView({ block: 'start' });
    h?.focus({ preventScroll: true });
  };
  skip.addEventListener('click', toCredits);
  q('[data-chapter-credits]')?.addEventListener('click', toCredits);
  let idle = 0;
  addEventListener(
    'scroll',
    () => {
      if (failed) return; // the stills scroll freely
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        const u = unitNow();
        if (u < INTRO || u >= units) return;
        const t = snapTarget(beats, timeAt(table, u));
        if (t !== null) scrollToUnit(unitAt(table, t));
      }, 600);
    },
    { passive: true },
  );
  addEventListener('resize', layout);

  const seek = (n: number, t: number) => {
    const v = videos[n - 1];
    if (!v || v.readyState < 1 || v.seeking) return;
    const target = Math.min(frameTime(t, FPS), (v.duration || t + 1) - 0.5 / FPS);
    if (!sameFrame(v.currentTime, target, FPS)) v.currentTime = target;
  };
  const caps = [...document.querySelectorAll<HTMLElement>('[data-cap-act]')];
  const cues = [...document.querySelectorAll<HTMLElement>('[data-cue]')];
  const prog = q<HTMLElement>('[data-prog]');

  let head = 0;
  let lastNow = performance.now();
  const opacity: string[] = [];
  const loop = (now: number = performance.now()) => {
    const step = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    if (drawer.isOpen()) {
      raf = requestAnimationFrame(loop);
      return;
    }
    const u = unitNow();
    const want = timeAt(table, u);
    head = easeToward(head, want, step);
    const f = frameAt(clock, head);
    seek(f.act, f.local);
    if (f.next) seek(f.next.act, f.next.local);
    videos.forEach((v, i) => {
      const n = i + 1;
      const o = n === f.act ? '1' : f.next && n === f.next.act ? f.next.mix.toFixed(3) : '0';
      if (opacity[i] !== o) v.style.opacity = opacity[i] = o;
    });

    // What is drawn: the primary act's last seeked frame, if it is near where the clock is.
    const drawn = shown[f.act];
    const fresh = drawn !== undefined && Math.abs(drawn - f.local) < 0.5;
    const dt = fresh ? start(f.act - 1) + drawn : head;
    const past = u >= units - 0.01 && scrollY > range;
    if (!started && fresh && u > INTRO && !past) {
      started = true;
      document.dispatchEvent(new Event('film_start'));
    }
    if (started && !finished && past) {
      finished = true;
      document.dispatchEvent(new Event('film_complete'));
    }
    overlay.classList.toggle('past', past);
    stage.classList.toggle('past', past);
    // The score's scene: the title screen, the act on screen, or the credits.
    soundScene(past ? 'closing' : u > INTRO ? `act${f.act}` : 'opening');
    drawnAct = f.act;
    // An act still downloading has no frame yet: show the project's still (or the act's poster) and
    // its card from the clock, so a chapter jump on a slow connection is never a black screen.
    const waiting = drawn === undefined && u > INTRO;
    const active = u > INTRO && (fresh || waiting) ? activeBeat(beats, dt) : null;
    if (waitImg) {
      const a = film.acts[f.act - 1];
      const b = active && waiting ? a?.beats.find((x) => x.id === active.id) : undefined;
      const src = waiting && a ? `${b && 'still' in b && b.still ? b.still : a.poster}-1280.webp` : '';
      if (src && !waitImg.src.endsWith(src)) waitImg.src = src;
      if (waitImg.hidden === waiting) waitImg.hidden = !waiting;
    }
    if (loadingEl) {
      const msg = waiting ? `Loading Act ${['I', 'II', 'III'][f.act - 1] ?? f.act}…` : '';
      if (loadingEl.textContent !== msg) loadingEl.textContent = msg;
      if (loadingEl.hidden === waiting) loadingEl.hidden = !waiting;
    }
    const k = active ? focusAmount(active, dt) : 0;
    const fr = frameRect(vw, vh, k);
    if (ambient) ambient.style.opacity = String(k);
    // Feather the pushed frame's right edge into the blurred scene beside it.
    frameEl.style.maskImage = k ? `linear-gradient(to right, black ${100 - 10 * k}%, transparent)` : 'none';
    frameEl.style.transform = k ? `scale(${fr.width / frameRect(vw, vh, 0).width})` : 'none';

    let screen: Box | null = null;
    for (const h of hots) {
      const t = tracks[h.act];
      const hide = () => {
        if (!h.el.hidden) h.el.hidden = true;
        h.wasOn = false;
        h.poly.removeAttribute('class');
      };
      if (!active || active.id !== h.id || h.act !== f.act || !t || drawn === undefined) {
        h.last = null;
        hide();
        continue;
      }
      let bx = sample(t.boxes[h.key], drawn);
      let qd = sample(t.quads[h.key], drawn);
      if (bx) h.last = { t: drawn, q: qd, bx };
      else if (h.last && Math.abs(drawn - h.last.t) < HOLD) ({ bx, q: qd } = h.last);
      if (!bx) {
        hide();
        continue;
      }
      const X = (x: number) => fr.left + x * fr.width;
      const Y = (y: number) => fr.top + y * fr.height;
      const bandTop = frameRect(vw, vh, 0).top;
      const bandBot = bandTop + frameRect(vw, vh, 0).height;
      const v4 = (a: number[], i: number) => a[i] ?? 0;
      let x0 = X(v4(bx, 0));
      let y0 = Y(v4(bx, 1));
      let x1 = X(v4(bx, 2));
      let y1 = Y(v4(bx, 3));
      let pts: [number, number][] | null = null;
      if (qd) {
        const quad = qd;
        const xs = [0, 2, 4, 6].map((i) => X(v4(quad, i)));
        const ys = [1, 3, 5, 7].map((i) => Y(v4(quad, i)));
        x0 = Math.min(...xs);
        x1 = Math.max(...xs);
        y0 = Math.min(...ys);
        y1 = Math.max(...ys);
        pts = xs.map((x, i) => [x, Math.max(bandTop, Math.min(bandBot, v4(ys, i)))]);
      }
      if (h.key.endsWith(':screen')) screen = { x0, y0, x1, y1 };
      y0 = Math.max(y0, bandTop);
      y1 = Math.min(y1, bandBot);
      const min = h.wasOn ? 16 : 24; // hysteresis: no flicker at the size threshold
      if (!(y1 - y0 > min && x1 - x0 > min)) {
        hide();
        continue;
      }
      h.wasOn = true;
      if (h.el.hidden) h.el.hidden = false;
      Object.assign(h.el.style, {
        transform: `translate(${x0}px, ${y0}px)`,
        width: `${x1 - x0}px`,
        height: `${y1 - y0}px`,
      });
      if (pts) {
        h.poly.setAttribute('points', pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '));
        h.poly.setAttribute('class', h.hover || h.el === document.activeElement ? 'on hi' : 'on');
        h.el.style.clipPath = `polygon(${pts.map(([x, y]) => `${(x - x0).toFixed(1)}px ${(y - y0).toFixed(1)}px`).join(',')})`;
      }
    }

    // Brief card: from the push-in to just after the hold, beside the screen.
    const showCard = !!active && !past && dt >= active.focus[0] - 0.5;
    if (active && active.id !== cur) {
      cur = active.id;
      showBrief(cur);
    }
    brief.inert = !showCard;
    brief.classList.toggle('on', showCard);
    const chapter = past ? undefined : active?.id;
    if (chapter !== currentChapter) {
      currentChapter = chapter;
      for (const button of chapters) {
        if (button.dataset.chapter === chapter) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
    }
    if (showCard) {
      const base = frameRect(vw, vh, 0);
      const s = screen ?? {
        x0: fr.left + 0.15 * fr.width,
        y0: fr.top,
        x1: fr.left + 0.86 * fr.width,
        y1: fr.top + fr.height,
      };
      const p = placeCard(
        s,
        { w: brief.offsetWidth, h: brief.offsetHeight },
        {
          w: vw,
          bandTop: base.top,
          bandBot: base.top + base.height,
        },
      );
      brief.style.transform = `translate(${p.left}px, ${p.top}px)`;
    }

    // Captions and progress.
    caps.forEach((c, i) => {
      const n = i + 1;
      const local = head - start(i);
      // The act's heading stays up for the whole act (owner, 2026-12-12).
      c.classList.toggle('on', u > INTRO && !past && f.act === n && local >= 0.3);
    });
    cues.forEach((c, i) => {
      const cue = FILM_CUES[i];
      if (!cue) return;
      const fr0 = (cue.from - 1) / FPS;
      const fr1 = (cue.to - 1) / FPS;
      c.classList.toggle('on', !past && f.act === cue.act && f.local >= fr0 && f.local < fr1);
    });
    if (prog) prog.style.transform = `scaleX(${u / units})`;

    const v = videos[f.act - 1];
    stage.dataset.settled =
      Math.abs(want - head) < 0.005 && fresh && !!v && !v.seeking && Math.abs(drawn - f.local) < 1 / 30
        ? '1'
        : '0';
    raf = requestAnimationFrame(loop);
  };

  filmRoot.hidden = false;
  track.hidden = false;
  skip.hidden = false;
  root.dataset.film = 'on';
  soundScene = mountSound(overlay);
  layout();
  raf = requestAnimationFrame(loop);
}
