// The Sound switch on the film and the phone player: one score for the page, its state on
// html[data-sound] (off | on | hushed) and remembered in localStorage. A remembered "on" waits for
// the visitor's first touch or key, since browsers allow sound only after a gesture.
import { SCENES, createScore, type Scene, type Score } from './sound';

const KEY = 'avyakt-sound';
// The radio card's line per scene: the scene, then the cue's name where the score names it
// (Avyakt Adaptive Score V3: 00 The Unmanifest, 01 Beyond the Horizon, 02 Into the Void).
export const TRACKS: Readonly<Record<Scene, string>> = {
  opening: 'Opening: The Unmanifest',
  act1: 'Act I: Beyond the Horizon',
  act2: 'Act II: Into the Void',
  act3: 'Act III',
  closing: 'Closing',
};
// The V3 package's README says the score is not a SonicScript execution, so no tool is credited.
export const CREDIT = 'Original adaptive score';
const CARD_MS = 5000;
let score: Score | null = null;
let quiet = { drawer: false, panel: false };

const stored = () => {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
};
/** Whether the visitor already answered the sound question (or turned the switch either way). */
export const soundAnswered = () => {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true; // storage blocked: do not ask on every visit
  }
};
let setter: ((on: boolean) => Promise<void>) | null = null;
/** The sound question's answer: the mounted switch applies it (inside the answering click). */
export function chooseSound(on: boolean): void {
  if (setter) void setter(on);
  else remember(on);
}
const remember = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: the switch still works for this visit */
  }
};

/** Wire every [data-sound-switch] button inside `scope`; returns setScene for the player to call. */
export function mountSound(scope: ParentNode): (scene: string) => void {
  const btns = [...scope.querySelectorAll<HTMLButtonElement>('button[data-sound-switch]')];
  if (!btns.length) return () => undefined;
  const root = document.documentElement;
  score ??= createScore({
    context: () => new AudioContext(),
    fetch: (u, options) => fetch(u, options),
  });
  const s = score;
  addEventListener('pagehide', (event) => {
    if (event.persisted) s.setHidden(true, 0);
    else s.dispose();
  });
  addEventListener('pageshow', () => s.setHidden(document.hidden));
  let wanted = stored();
  let scene: Scene = 'opening';
  let cardScene: Scene | null = null;
  // The phone player has no title screen or credits: it starts on Act I.
  if (scope.querySelector('[data-phone-picture]')) {
    scene = 'act1';
    s.setScene(scene);
  }
  let hide = 0;
  // The radio card: an original "now playing" plate, shown when sound starts and on each act change.
  const host =
    scope.querySelector<HTMLElement>('[data-phone-picture]') ?? (btns[0]?.parentElement as HTMLElement);
  const card = document.createElement('div');
  card.className = 'now-playing';
  card.dataset.nowPlaying = '';
  card.hidden = true;
  card.setAttribute('role', 'status');
  const station = document.createElement('p');
  station.className = 'np-station';
  station.textContent = 'Avyakt Radio';
  const title = document.createElement('p');
  title.className = 'np-title';
  const credit = document.createElement('p');
  credit.className = 'np-credit';
  credit.textContent = CREDIT;
  card.append(station, title, credit);
  host.append(card);
  const showCard = () => {
    cardScene = scene;
    title.textContent = TRACKS[scene];
    card.hidden = false;
    clearTimeout(hide);
    hide = window.setTimeout(() => (card.hidden = true), CARD_MS);
  };
  const paint = () => {
    // The switch says its state ("Music: off" / "Music: on") so a visitor knows the film has music.
    for (const b of btns) {
      const label = b.querySelector('[data-sound-label]') ?? b;
      label.textContent = wanted ? 'Music: on' : 'Music: off';
      b.setAttribute('aria-pressed', String(wanted));
      b.toggleAttribute('data-on', wanted);
    }
    root.dataset.sound = !s.on ? 'off' : quiet.drawer || quiet.panel || document.hidden ? 'hushed' : 'on';
  };
  const apply = () => {
    s.hush(quiet.drawer || quiet.panel);
    paint();
  };
  const set = async (on: boolean) => {
    wanted = on;
    remember(on);
    paint();
    await s.setOn(on);
    apply();
    if (on && s.playing) {
      showCard();
      void s.preload(); // the rest of the score loads while the first cue plays
    } else card.hidden = true;
  };
  setter = set;
  // Toggle what the switch shows (a remembered "on" that has not started yet turns off).
  for (const b of btns) b.addEventListener('click', () => void set(!wanted));

  // A remembered "on": start at the first gesture anywhere except the switch itself.
  if (wanted) {
    const start = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('button[data-sound-switch]')) return;
      // Esc, Shift, Ctrl and Alt are not gestures that allow sound: keep waiting for one that is.
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      removeEventListener('pointerdown', start, true);
      removeEventListener('pointerup', start, true); // a touch tap counts as a gesture only on release
      removeEventListener('keydown', start, true);
      if (wanted && !s.on) void set(true);
    };
    addEventListener('pointerdown', start, true);
    addEventListener('pointerup', start, true);
    addEventListener('keydown', start, true);
  }

  // Hushed while a write-up is open or the tab is hidden.
  const dlg = document.querySelector('dialog[data-drawer]');
  if (dlg)
    new MutationObserver(() => {
      quiet = { ...quiet, drawer: dlg.hasAttribute('open') };
      apply();
    }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  // The phone's full-screen film (a dialog): hushed while it is closed.
  if (scope instanceof HTMLDialogElement) {
    const panel = () => {
      quiet = { ...quiet, panel: !scope.open };
      apply();
    };
    new MutationObserver(panel).observe(scope, { attributes: true, attributeFilter: ['open'] });
  }
  document.addEventListener('visibilitychange', () => {
    s.setHidden(document.hidden);
    paint();
  });
  paint();
  return (name: string) => {
    if (!(SCENES as readonly string[]).includes(name) || name === scene) return;
    scene = name as Scene;
    s.setScene(scene);
    if (s.playing && scene !== cardScene) showCard();
  };
}
