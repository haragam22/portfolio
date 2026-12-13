// Boot the Space sandbox: load artifacts → state from URL → DOM UI → 3D (desktop + WebGL) or
// the 2D map (narrow screens). Artifact failure leaves the Directory link as the way on.
import { FALLBACK_ROUTE, afterFirstPaint, loadSpace, type SpaceData } from '../../engine/semantic';
import { contextFrom, decodeUrl, encodeUrl, type SpaceState } from '../../state';
import { createStore, type Store } from './store';
import { mountUi } from './ui';
import { mountMap2d } from './map2d';
import { isEditable } from '../flight/flight';
import type { SceneColors } from './scene/Scene';

export const NARROW = '(max-width: 47.99rem)';

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function status(root: HTMLElement, text: string, link = false) {
  const p = root.querySelector<HTMLElement>('[data-space-status]');
  if (!p) return;
  p.hidden = false;
  p.replaceChildren(text);
  if (link) {
    const a = document.createElement('a');
    a.href = FALLBACK_ROUTE;
    a.className = 'link';
    a.textContent = 'See all work in the Directory';
    p.append(' ', a);
  }
}

function syncUrl(store: Store, ctx: ReturnType<typeof contextFrom>) {
  let queued = false;
  store.subscribe(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const { search, hash } = encodeUrl(store.get(), ctx);
      const next = `${location.pathname}${search}${hash}`;
      if (next !== `${location.pathname}${location.search}${location.hash}`)
        history.replaceState(null, '', next);
    });
  });
  addEventListener('popstate', () => store.replace(decodeUrl(location.search, location.hash, ctx)));
}

/** Fly button and the F key (never while typing). The scene's FlightRig does the flying. */
function mountFly(root: HTMLElement, store: Store) {
  const btn = root.querySelector<HTMLButtonElement>('[data-fly]');
  const help = root.querySelector<HTMLElement>('[data-fly-help]');
  if (!btn || !help) return;
  btn.hidden = false;
  const sync = () => {
    const on = store.get().flight;
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? 'Stop flying' : 'Fly';
    help.hidden = !on;
    root.dataset.flight = on ? 'on' : 'off';
  };
  btn.addEventListener('click', () => store.dispatch({ type: 'flight', value: !store.get().flight }));
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey || isEditable(e.target)) return;
    store.dispatch({ type: 'flight', value: !store.get().flight });
  });
  store.subscribe(sync);
  sync();
}

/** Share: the current URL already encodes the view (encodeUrl); show it and copy it. */
function mountShare(root: HTMLElement) {
  const btn = root.querySelector<HTMLButtonElement>('[data-share]');
  const out = root.querySelector<HTMLOutputElement>('[data-share-out]');
  if (!btn || !out) return;
  btn.addEventListener('click', () => {
    requestAnimationFrame(() => {
      const url = location.href;
      out.textContent = url;
      navigator.clipboard?.writeText(url).then(
        () => (out.textContent = `Copied: ${url}`),
        () => (out.textContent = url),
      );
    });
  });
}

export async function mountSpace(doc: Document = document): Promise<void> {
  const root = doc.querySelector<HTMLElement>('[data-space]');
  if (!root) return;
  await afterFirstPaint();
  const loaded = await loadSpace();
  if (!loaded.ok) {
    root.dataset.state = 'fallback';
    status(root, 'The map could not load.', true);
    return;
  }
  const data: SpaceData = loaded.data;
  const ctx = contextFrom(data);
  const store = createStore(ctx, decodeUrl(location.search, location.hash, ctx));
  const ui = mountUi(root, data, store);
  mountShare(root);

  const stage = root.querySelector<HTMLElement>('[data-scene]');
  const overlay = root.querySelector<HTMLElement>('[data-labels]');
  const mapHost = root.querySelector<HTMLElement>('[data-map2d]');
  let map: ReturnType<typeof mountMap2d> | null = null;

  const render = (s: SpaceState, prev: SpaceState | null) => {
    const view = ui.render(s, prev);
    map?.render(s, view);
  };
  store.subscribe(render);
  syncUrl(store, ctx);

  const narrow = matchMedia(NARROW).matches;
  if (narrow && mapHost) {
    map = mountMap2d(mapHost, data, store);
    root.dataset.mode = '2d';
  } else if (!webglAvailable()) {
    root.dataset.mode = 'none';
    if (mapHost) map = mountMap2d(mapHost, data, store);
    status(
      root,
      'The 3D map needs WebGL, which this browser has turned off. The list beside it works the same.',
      true,
    );
  } else if (stage && overlay) {
    root.dataset.mode = '3d';
    const colors: SceneColors = {
      contam: token('--contam'),
      bg: token('--bg'),
      text: token('--text'),
      muted: token('--muted'),
      faint: token('--line'),
      edge: token('--line-2'),
      signal: token('--signal'),
    };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The scene chunk (three + R3F) loads after the DOM UI is live.
    mountFly(root, store);
    import('./scene/mountScene')
      .then(({ mountScene }) => {
        const unmount = mountScene(stage, {
          data,
          store,
          colors,
          reduced,
          overlay,
          onFail: () => {
            unmount();
            root.dataset.mode = 'none';
            status(root, 'The 3D map stopped. The list beside it works the same.', true);
          },
        });
      })
      .catch(() => {
        root.dataset.mode = 'none';
        status(root, 'The 3D map could not load.', true);
      });
  }
  render(store.get(), null);
  root.dataset.state = 'ready';
  root
    .querySelector<HTMLElement>('[data-space-status]')
    ?.toggleAttribute('hidden', root.dataset.mode !== 'none');
}
