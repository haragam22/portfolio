// The sound question (owner 2026-12-14): shown once, while the film downloads behind it.
import { chooseSound, soundAnswered } from './soundSwitch';

const TICK_MS = 250; // how often the download line updates

/** Ask "with sound or without?" unless the visitor already answered; `progress` is 0..1 or null. */
export function askSound(progress: () => number | null): Promise<void> {
  const gate = document.querySelector<HTMLDialogElement>('dialog[data-sound-gate]');
  const on = gate?.querySelector<HTMLButtonElement>('[data-gate-on]');
  const off = gate?.querySelector<HTMLButtonElement>('[data-gate-off]');
  const line = gate?.querySelector<HTMLElement>('[data-gate-progress]');
  if (!gate || !on || !off || !line || gate.open || soundAnswered()) return Promise.resolve();
  return new Promise((resolve) => {
    const paint = () => {
      const f = progress();
      const text =
        f === null
          ? 'Loading the film…'
          : f >= 1
            ? 'The film is ready'
            : `Loading the film… ${Math.floor(f * 100)}%`;
      if (line.textContent !== text) line.textContent = text;
    };
    paint();
    const timer = window.setInterval(paint, TICK_MS);
    let done = false;
    // The click that answers is also the gesture browsers need before a page may play sound.
    const answer = (sound: boolean) => {
      if (done) return;
      done = true;
      window.clearInterval(timer);
      chooseSound(sound);
      gate.close();
      resolve();
    };
    on.addEventListener('click', () => answer(true));
    off.addEventListener('click', () => answer(false));
    gate.addEventListener('cancel', (e) => {
      e.preventDefault();
      answer(false); // Esc: without sound
    });
    gate.showModal();
    on.focus();
  });
}
