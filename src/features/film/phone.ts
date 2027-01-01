/**
 * The phone film (spec §5.7, F3b): a 4:3 picture played chapter by chapter. Next (or a swipe left)
 * plays forward to the next stop and holds; Previous (or a swipe right) cuts back; the chapter list
 * jumps. The card under the picture names what is on screen; a tap on the picture at a project, or
 * "Read the write-up", opens the drawer full width. Visitors who get the wide-screen film, reduced
 * motion or no JS never see this.
 *
 * Since 2026-12-13 (owner) the player is a full-screen dialog opened by "View in 3D" under the title;
 * the phone home stays the normal page. The page behind is locked while it is open; Close, Esc and the
 * phone's Back button all leave it where the visitor was. A step asked while an act is still loading
 * shows "Loading the film…" and further taps wait for it (they used to queue extra steps).
 */
import film from '../../data/film.json';
import { mountSound } from './soundSwitch';
import { askSound } from './gate';
import { createProgress, fetchWhole, stopOnLeave } from './preload';
import { ACTS } from '../../lib/film';
import { buildStops, planMove, type Leg, type Stop } from './chapters';
import { mountDrawer } from './drawer';
import { canFilm, info, opener } from './mount';

const SWIPE_PX = 50;
const TAP_PX = 10;
const ARRIVE_S = 1 / 48;

export function canPhone(): boolean {
  return !matchMedia('(prefers-reduced-motion: reduce)').matches && !canFilm();
}

export function mountPhone(): void {
  const root = document.documentElement;
  const sec = document.querySelector<HTMLDialogElement>('dialog[data-phone]');
  const launch = document.querySelector<HTMLElement>('[data-phone-launch]');
  const openBtn = launch?.querySelector<HTMLButtonElement>('[data-phone-open]');
  if (!sec || !canPhone()) return;
  const q = <T extends HTMLElement>(s: string) => sec.querySelector<T>(s);
  const pic = q<HTMLElement>('[data-phone-picture]');
  const kind = q<HTMLElement>('[data-phone-kind]');
  const title = q<HTMLElement>('[data-phone-title]');
  const line = q<HTMLElement>('[data-phone-line]');
  const status = q<HTMLElement>('[data-phone-status]');
  const closeBtn = q<HTMLButtonElement>('[data-phone-close]');
  const slot = q<HTMLElement>('[data-phone-read-slot]');
  const prev = q<HTMLButtonElement>('[data-phone-prev]');
  const next = q<HTMLButtonElement>('[data-phone-next]');
  const list = sec.querySelector<HTMLSelectElement>('[data-phone-chapters]');
  const videos = [...sec.querySelectorAll<HTMLVideoElement>('video[data-phone-video]')];
  const drawer = mountDrawer();
  if (
    !pic ||
    !kind ||
    !title ||
    !line ||
    !status ||
    !slot ||
    !prev ||
    !next ||
    !list ||
    !videos.length ||
    !drawer ||
    !launch ||
    !openBtn ||
    !closeBtn
  )
    return;

  const srcOf = (n: number) => `/film/phone/act${n}.mp4`;
  const bytes = createProgress([1, 2, 3].map(srcOf));
  const asked = new Set<number>();
  const leaving = stopOnLeave(() => {
    const before = [...asked];
    asked.clear();
    before.forEach(want);
  });
  // Each act is downloaded whole and played from memory (owner 2026-12-14: no step waits on the
  // network). A copy the engine cannot play falls back to streaming the file (see the error handler).
  const want = (n: number) => {
    const v = videos[n - 1];
    if (v && !v.src && !asked.has(n)) {
      asked.add(n);
      const signal = leaving();
      if (!v.poster && v.dataset.poster) v.poster = v.dataset.poster;
      fetchWhole(srcOf(n), (l, t) => bytes.update(srcOf(n), l, t), signal)
        .then((b) => {
          if (root.dataset.film === 'off') return;
          v.preload = 'auto';
          v.src = URL.createObjectURL(b);
        })
        .catch(() => {
          if (signal.aborted) return;
          if (n === 1) return fail();
          v.preload = 'auto';
          v.src = srcOf(n);
        });
    }
    return v;
  };
  const fail = () => {
    if (sec.open) sec.close();
    launch.hidden = true;
    root.dataset.film = 'off';
  };
  videos.forEach((v, i) =>
    v.addEventListener('error', () => {
      if (v.src.startsWith('blob:')) {
        URL.revokeObjectURL(v.src);
        v.src = srcOf(i + 1);
      } else if (i === 0) fail();
    }),
  );
  // Act I's video (≈ 2 MB) waits for the page's own load, so it never competes with the poster and
  // fonts for first paint on a slow phone connection. Next before then simply starts it.
  if (document.readyState === 'complete') want(1);
  else addEventListener('load', () => want(1), { once: true });

  const stops = buildStops(film);
  let idx = 0;
  let act = 1;
  let legs: Leg[] = [];
  let raf = 0;

  const soundScene = mountSound(sec);
  const show = (n: number) => {
    act = n;
    soundScene(`act${n}`);
    videos.forEach((v, i) => (v.hidden = i !== n - 1));
  };

  for (const v of videos)
    v.addEventListener('playing', () => document.dispatchEvent(new Event('film_start')), { once: true });
  let toCredits = false; // set by Roll the credits, read when the dialog closes
  const card = (s: Stop) => {
    slot.replaceChildren();
    if (s.kind === 'opener') {
      const a = ACTS[s.act - 1];
      kind.textContent = `Act ${a?.numeral ?? s.act}`;
      title.textContent = a?.title ?? '';
      line.textContent = 'Press Next or swipe the picture to play to the next project.';
    } else if (s.kind === 'hold') {
      const i = info(s.id);
      kind.textContent = i.kind;
      title.textContent = i.title;
      line.textContent = i.line;
      const read = opener(s.id, i, drawer, 'btn', 'Read the write-up');
      read.dataset.phoneRead = '';
      slot.append(read);
    } else {
      document.dispatchEvent(new Event('film_complete'));
      kind.textContent = 'The end';
      title.textContent = 'Credits';
      line.textContent = 'The people, the results and the tools behind the film.';
      const a = document.createElement('a');
      a.href = '#credits-h';
      a.className = 'btn';
      a.textContent = 'Roll the credits';
      // Leave 3D mode and start at the credits themselves, the name first (owner 2026-12-13).
      a.addEventListener('click', (e) => {
        e.preventDefault();
        toCredits = true;
        sec.close();
      });
      slot.append(a);
    }
    list.value = s.id;
    prev.disabled = idx === 0;
    next.disabled = idx === stops.length - 1;
    sec.dataset.stop = s.id;
  };

  const arrive = () => {
    cancelAnimationFrame(raf);
    sec.dataset.playing = '0';
    const s = stops[idx];
    if (s) card(s);
    // Warm the next act while the visitor reads.
    const after = stops[idx + 1];
    if (after && after.act !== act) want(after.act);
  };

  const watch = () => {
    const leg = legs[0];
    const v = videos[act - 1];
    if (!leg || !v) return arrive();
    if (v.currentTime >= leg.to - ARRIVE_S || v.ended) {
      v.pause();
      if (Math.abs(v.currentTime - leg.to) > ARRIVE_S) v.currentTime = leg.to;
      legs.shift();
      return run();
    }
    raf = requestAnimationFrame(watch);
  };

  const loading = (on: boolean) => {
    if (on) sec.dataset.loading = '1';
    else delete sec.dataset.loading;
    status.textContent = on ? 'Loading the film…' : '';
  };

  const run = (): void => {
    cancelAnimationFrame(raf);
    const leg = legs[0];
    if (!leg) return arrive();
    const v = want(leg.act);
    if (!v) return arrive();
    show(leg.act);
    if (v.readyState < 1) {
      // Not loaded yet: say so, and go on once it knows its length. Taps meanwhile wait (see go).
      loading(true);
      v.addEventListener(
        'loadedmetadata',
        () => {
          loading(false);
          run();
        },
        { once: true },
      );
      return;
    }
    if (Math.abs(v.currentTime - leg.from) > 0.05) v.currentTime = leg.from;
    if (leg.to - leg.from <= ARRIVE_S) {
      v.pause();
      legs.shift();
      return run();
    }
    sec.dataset.playing = '1';
    void v.play().catch(() => undefined);
    raf = requestAnimationFrame(watch);
  };

  /** Play forward to stop i (Next, swipe), or cut straight to it (chapter list, Previous). */
  const go = (i: number, cut = false) => {
    if (sec.dataset.loading === '1') return;
    const to = stops[Math.max(0, Math.min(stops.length - 1, i))];
    if (!to) return;
    idx = stops.indexOf(to);
    const v = videos[act - 1];
    legs = cut
      ? [{ act: to.act, from: to.local, to: to.local }]
      : planMove({ act, local: v?.currentTime ?? 0 }, to);
    run();
  };

  next.addEventListener('click', () => go(idx + 1));
  prev.addEventListener('click', () => go(idx - 1));
  list.addEventListener('change', () =>
    go(
      stops.findIndex((s) => s.id === list.value),
      true,
    ),
  );

  let down: { x: number; y: number } | null = null;
  pic.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  pic.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
    else if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) {
      const s = stops[idx];
      const read = slot.querySelector<HTMLElement>('[data-phone-read]');
      if (s?.kind === 'hold' && sec.dataset.playing !== '1' && read) drawer.open(s.id, read);
    }
  });

  // Full-screen mode. History gets one entry while it is open, so the phone's Back button closes it.
  const STATE = 'avyakt-3d';
  const creditsHead = document.getElementById('credits-h');
  const rollCredits = () => {
    if (!creditsHead) return;
    creditsHead.scrollIntoView({ block: 'start' });
    creditsHead.focus({ preventScroll: true });
  };
  const openFilm = () => {
    if (sec.open) return;
    root.dataset.phone3d = '';
    sec.showModal();
    history.pushState({ [STATE]: true }, '');
    next.focus();
    // All three acts download now; a first-timer is asked about sound meanwhile.
    want(1);
    want(2);
    want(3);
    void askSound(() => bytes.fraction()).then(() => {
      if (sec.open) next.focus();
    });
  };
  sec.addEventListener('close', () => {
    cancelAnimationFrame(raf);
    videos.forEach((v) => v.pause());
    sec.dataset.playing = '0';
    delete root.dataset.phone3d;
    const credits = toCredits;
    toCredits = false;
    if (!credits) openBtn.focus();
    const ours = (history.state as Record<string, unknown> | null)?.[STATE];
    // Going back restores the old scroll spot, so the jump to the credits waits until it has.
    if (credits && ours)
      addEventListener('popstate', () => requestAnimationFrame(rollCredits), { once: true });
    else if (credits) rollCredits();
    if (ours) history.back();
  });
  addEventListener('popstate', () => {
    if (sec.open) sec.close();
  });
  openBtn.addEventListener('click', openFilm);
  document.querySelector('[data-enter-film]')?.addEventListener('click', (e) => {
    if (launch.hidden) return; // the film failed: the link goes to the stills
    e.preventDefault();
    openFilm();
  });
  closeBtn.addEventListener('click', () => sec.close());

  launch.hidden = false;
  root.dataset.film = 'phone';
  const first = stops[0];
  if (first) card(first);
}
