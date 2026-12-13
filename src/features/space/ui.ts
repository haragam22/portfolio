// The sandbox's DOM: preset chips, steering pad, live equation, ranked list and drawer.
// Every scene action has an equivalent here (archive/technical-dots.md §2: DOM UI never depends on WebGL).
// All text goes in with textContent; links only to validated /work/<id> routes.
import type { SpaceData } from '../../engine/semantic';
import type { SpaceState } from '../../state';
import type { Store } from './store';
import { computeView, equation, explain, fmtScore, recordAt, type View } from './derive';
import { labRanking } from '../../engine/lab';
import { mountLabPanel } from './labPanel';

const PAD_STEP = 0.01;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function q<T extends Element>(root: ParentNode, sel: string): T {
  const e = root.querySelector<T>(sel);
  if (!e) throw new Error(`missing ${sel}`);
  return e;
}

export function signed(x: number): string {
  const s = x.toFixed(3);
  return x >= 0 ? `+${s}` : `−${s.slice(1)}`;
}

function roundStep(x: number): number {
  const r = Math.round(x / PAD_STEP) * PAD_STEP;
  return Math.min(1, Math.max(-1, Number(r.toFixed(2)) || 0));
}

export interface Ui {
  render(s: SpaceState, prev: SpaceState | null): View;
}

export function mountUi(root: HTMLElement, data: SpaceData, store: Store): Ui {
  const presets = q<HTMLElement>(root, '[data-presets]');
  const sx = q<HTMLInputElement>(root, '[data-steer-x]');
  const sy = q<HTMLInputElement>(root, '[data-steer-y]');
  const pad = q<HTMLElement>(root, '[data-pad]');
  const handle = q<HTMLElement>(root, '[data-pad-handle]');
  const eq = q<HTMLElement>(root, '[data-equation]');
  const list = q<HTMLOListElement>(root, '[data-ranking]');
  const drawer = q<HTMLElement>(root, '[data-drawer]');
  const dTitle = q<HTMLElement>(root, '[data-drawer-title]');
  const dBody = q<HTMLElement>(root, '[data-drawer-body]');
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  const close = q<HTMLButtonElement>(root, '[data-drawer-close]');

  // Axis labels come from steering.json.
  const { research, security } = data.axes;
  q<HTMLElement>(root, '[data-axis-x]').textContent =
    `${research.negativeLabel} to ${research.positiveLabel}`;
  q<HTMLElement>(root, '[data-axis-y]').textContent =
    `${security.negativeLabel} to ${security.positiveLabel}`;
  for (const [sel, text] of [
    ['[data-pad-left]', research.negativeLabel],
    ['[data-pad-right]', research.positiveLabel],
    ['[data-pad-bottom]', security.negativeLabel],
    ['[data-pad-top]', security.positiveLabel],
  ] as const)
    q<HTMLElement>(root, sel).textContent = text;
  sx.disabled = !research.enabled;
  sy.disabled = !security.enabled;
  if (research.experimental || security.experimental) {
    q<HTMLElement>(root, '[data-axes-note]').textContent =
      'Both directions are experimental: each was validated on fewer than 10 checks.';
  }

  // Presets: native radios, so arrow keys work.
  const radios = data.presets.map((p) => {
    const label = el('label', 'chip');
    const input = el('input');
    input.type = 'radio';
    input.name = 'preset';
    input.value = p.id;
    input.addEventListener('change', () => input.checked && store.dispatch({ type: 'preset', id: p.id }));
    label.append(input, el('span', undefined, p.text));
    presets.append(label);
    return input;
  });

  const steerTo = (x: number, y: number) =>
    store.dispatch({ type: 'steer', value: [roundStep(x), roundStep(y)] });
  sx.addEventListener('input', () => steerTo(Number(sx.value), store.get().steer[1]));
  sy.addEventListener('input', () => steerTo(store.get().steer[0], Number(sy.value)));

  // Pointer drag on the pad (the range inputs are the keyboard and screen-reader equivalent).
  const fromPointer = (ev: PointerEvent) => {
    const r = pad.getBoundingClientRect();
    steerTo(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2);
  };
  pad.addEventListener('pointerdown', (ev) => {
    pad.setPointerCapture(ev.pointerId);
    fromPointer(ev);
  });
  pad.addEventListener('pointermove', (ev) => pad.hasPointerCapture(ev.pointerId) && fromPointer(ev));
  q<HTMLButtonElement>(root, '[data-pad-reset]').addEventListener('click', () => steerTo(0, 0));

  // Ranked list: one button per project; it opens the drawer. Replaces the prerendered links.
  list.replaceChildren();
  const rows = new Map<
    string,
    { li: HTMLLIElement; btn: HTMLButtonElement; rank: HTMLElement; score: HTMLElement; delta: HTMLElement }
  >();
  let lastOpener: HTMLButtonElement | null = null;
  for (const r of data.records.filter((x) => x.kind === 'project')) {
    const li = el('li');
    li.dataset.parent = r.id;
    const btn = el('button', 'row');
    btn.type = 'button';
    btn.dataset.select = r.id;
    const rank = el('span', 'rank');
    const score = el('span', 'score');
    const delta = el('span', 'delta');
    btn.append(rank, ' ', el('span', `title side-${r.side}`, r.title), ' ', score, ' ', delta);
    btn.addEventListener('click', () => {
      lastOpener = btn;
      store.dispatch({ type: 'select', id: store.get().selectedId === r.id ? null : r.id });
    });
    li.append(btn);
    rows.set(r.id, { li, btn, rank, score, delta });
  }
  // Lab fixtures: shown only while poisoned. Not buttons: they have no case study.
  const fixtureRows = new Map<string, { li: HTMLLIElement; rank: HTMLElement; score: HTMLElement }>();
  for (const f of data.lab.fixtures) {
    const li = el('li', `fixture prov-${f.provenance}`);
    li.dataset.parent = f.id;
    const row = el('div', 'row');
    const rank = el('span', 'rank');
    const score = el('span', 'score');
    const label =
      f.provenance === 'untrusted' ? 'synthetic, untrusted source' : 'synthetic, unverified source';
    const title = el('span', 'title');
    title.append(el('span', 'fx-text', f.text), el('span', 'fx-prov', label));
    row.append(rank, ' ', title, ' ', score, ' ', el('span', 'delta'));
    li.append(row);
    fixtureRows.set(f.id, { li, rank, score });
  }
  const labPanel = mountLabPanel(root, data, store);

  tabs.forEach((t) =>
    t.addEventListener('click', () =>
      store.dispatch({ type: 'drawerTab', value: t.dataset.tab === 'why' ? 'why' : 'case' }),
    ),
  );
  close.addEventListener('click', () => store.dispatch({ type: 'select', id: null }));
  root.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && store.get().selectedId !== null) store.dispatch({ type: 'select', id: null });
  });

  function renderDrawer(s: SpaceState, view: View) {
    const why = explain(data, view, s.selectedId);
    const rec = recordAt(data, s.selectedId);
    drawer.hidden = !why || !rec;
    if (!why || !rec) return;
    dTitle.textContent = why.title;
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tab === s.drawerTab)));
    dBody.replaceChildren();
    if (s.drawerTab === 'case') {
      const best = recordAt(data, why.bestId) ?? rec;
      if (best.heading) dBody.append(el('h3', undefined, best.heading));
      dBody.append(el('p', undefined, best.text));
      const a = el('a', 'link', 'Read the case study');
      a.href = why.route; // validated ^/work/[a-z0-9-]+$ in parseSpace
      dBody.append(a);
      return;
    }
    const dl = el('dl', 'why');
    const add = (k: string, v: string) => dl.append(el('dt', undefined, k), el('dd', undefined, v));
    add(
      'Rank',
      why.rank === why.baseRank ? `${why.rank}` : `${why.rank} (${why.baseRank} with the pad centred)`,
    );
    add('Score', `${fmtScore(why.score)} cosine similarity`);
    add('Steering', `${signed(why.steeringDelta)} from the pad`);
    add('Matched on', why.bestHeading);
    dBody.append(dl);
    dBody.append(el('h3', undefined, 'Nearest work'));
    const ul = el('ul', 'near');
    for (const n of why.neighbours) {
      const li = el('li');
      li.append(
        el('span', undefined, n.heading ? `${n.title}, ${n.heading}` : n.title),
        el('span', 'score', fmtScore(n.score)),
      );
      ul.append(li);
    }
    dBody.append(ul);
    dBody.append(
      el(
        'p',
        'muted',
        `The map keeps ${Math.round(why.variance3d * 100)}% of the variation (3 of ${data.dim} dimensions). Ranking uses all ${data.dim}, so a nearby point is not always a close match. Scores are cosine similarities, not probabilities.`,
      ),
    );
  }

  return {
    render(s, prev) {
      const view = computeView(data, s);
      radios.forEach((r) => (r.checked = r.value === s.presetId));
      sx.value = String(s.steer[0]);
      sy.value = String(s.steer[1]);
      sx.setAttribute('aria-valuetext', `${s.steer[0].toFixed(2)}`);
      sy.setAttribute('aria-valuetext', `${s.steer[1].toFixed(2)}`);
      handle.style.transform = `translate(${(s.steer[0] * 50).toFixed(2)}%, ${(-s.steer[1] * 50).toFixed(2)}%)`;
      eq.textContent = equation(data, s);

      // In the lab, the list is the lab index (a copy with fixtures); otherwise the semantic ranking.
      const items =
        s.lab === 'clean'
          ? view.ranking.map((r) => ({ id: r.parent, score: r.score, kind: 'project' as const }))
          : labRanking(view.q, data, s.lab);
      const cleanRank = new Map(view.ranking.map((r, i) => [r.parent, i] as const));
      // Reorder only when the order changed, so focus and scroll stay put.
      const order = items.map((it) => it.id);
      const current = [...list.children].map((c) => (c as HTMLElement).dataset.parent);
      if (order.join() !== current.join())
        list.replaceChildren(
          ...order
            .map((id) => rows.get(id)?.li ?? fixtureRows.get(id)?.li)
            .filter((x): x is HTMLLIElement => !!x),
        );
      items.forEach((it, i) => {
        const fx = fixtureRows.get(it.id);
        if (fx) {
          fx.rank.textContent = String(i + 1);
          fx.score.textContent = fmtScore(it.score);
          return;
        }
        const row = rows.get(it.id);
        if (!row) return;
        row.rank.textContent = String(i + 1);
        row.score.textContent = fmtScore(it.score);
        if (s.lab === 'clean') {
          const base = view.base.find((b) => b.parent === it.id)?.score ?? it.score;
          row.delta.textContent = Math.abs(it.score - base) < 0.0005 ? '' : signed(it.score - base);
        } else {
          const moved = i - (cleanRank.get(it.id) ?? i);
          row.delta.textContent = moved === 0 ? '' : moved > 0 ? `down ${moved}` : `up ${-moved}`;
        }
        row.btn.setAttribute('aria-pressed', String(recordAt(data, s.selectedId)?.parent === it.id));
      });
      labPanel.render(s, view);
      renderDrawer(s, view);
      if (s.selectedId !== null && prev?.selectedId !== s.selectedId) dTitle.focus({ preventScroll: true });
      if (s.selectedId === null && prev?.selectedId) lastOpener?.focus({ preventScroll: true });
      return view;
    },
  };
}
