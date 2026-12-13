// Mobile map: the first two PCA components as an SVG, no WebGL. The SVG is prerendered at build
// time (map2dSvg.ts); this only wires clicks and updates classes. Points are not focusable; the
// ranked list is their keyboard equivalent.
import type { SpaceData } from '../../engine/semantic';
import type { SpaceState } from '../../state';
import type { Store } from './store';
import { recordAt, type View } from './derive';
import { map2dSvg } from './map2dSvg';

export function mountMap2d(host: HTMLElement, data: SpaceData, store: Store) {
  if (!host.querySelector('svg.map2d')) {
    // Fallback when the page did not prerender it: parse our own markup (ids and numbers only).
    const doc = new DOMParser().parseFromString(map2dSvg(data), 'image/svg+xml');
    host.replaceChildren(document.importNode(doc.documentElement, true));
  }
  const dots = data.records.map((r) => {
    const d = host.querySelector<SVGCircleElement>(`circle.pt[data-id="${CSS.escape(r.id)}"]`);
    d?.addEventListener('click', () => store.dispatch({ type: 'select', id: r.parent }));
    return d;
  });
  const fixtures = data.lab.fixtures.map((f) =>
    host.querySelector<SVGCircleElement>(`circle.fixture[data-id="${CSS.escape(f.id)}"]`),
  );
  const query = host.querySelector<SVGCircleElement>('circle.query');

  return {
    render(s: SpaceState, view: View) {
      query?.setAttribute('cx', view.queryPoint[0].toFixed(4));
      query?.setAttribute('cy', (-view.queryPoint[1]).toFixed(4));
      query?.classList.add('on');
      fixtures.forEach((d) => d?.toggleAttribute('hidden', s.lab !== 'poisoned'));
      const top = new Set(view.ranking.slice(0, 3).map((r) => r.parent));
      const sel = recordAt(data, s.selectedId)?.parent;
      data.records.forEach((r, i) => {
        const d = dots[i];
        if (!d) return;
        d.classList.toggle('top', top.has(r.parent));
        d.classList.toggle('sel', r.parent === sel);
      });
    },
  };
}
