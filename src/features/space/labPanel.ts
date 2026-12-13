// Security lab controls and metrics (archive/technical-dots.md §5). The lab switch dispatches the same `lab`
// action as the URL; every number shown is computed in the browser by src/engine/lab, from data
// already loaded, so no lab action makes a network request.
import { LAB_STATES, evaluateLab, evaluateQuery, relevantSet, type LabState } from '../../engine/lab';
import type { SpaceData } from '../../engine/semantic';
import type { SpaceState } from '../../state';
import type { Store } from './store';
import type { View } from './derive';

const NAMES: Record<LabState, string> = { clean: 'Clean', poisoned: 'Poisoned', defended: 'Defended' };

function q<T extends Element>(root: ParentNode, sel: string): T {
  const e = root.querySelector<T>(sel);
  if (!e) throw new Error(`missing ${sel}`);
  return e;
}

function cell(tag: 'th' | 'td', text: string, cls?: string) {
  const c = document.createElement(tag);
  c.textContent = text;
  if (cls) c.className = cls;
  return c;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function mountLabPanel(root: HTMLElement, data: SpaceData, store: Store) {
  const radios = [...root.querySelectorAll<HTMLInputElement>('[data-lab-states] input[name="lab"]')];
  const metrics = q<HTMLElement>(root, '[data-lab-metrics]');
  const summary = q<HTMLElement>(root, '[data-lab-summary]');
  radios.forEach((r) =>
    r.addEventListener('change', () => {
      if (r.checked && (LAB_STATES as readonly string[]).includes(r.value)) {
        store.dispatch({ type: 'lab', value: r.value as LabState });
      }
    }),
  );
  q<HTMLButtonElement>(root, '[data-lab-reset]').addEventListener('click', () =>
    store.dispatch({ type: 'lab', value: 'clean' }),
  );

  // Aggregate over the judged lab queries at the pad centre: the same definition as the offline
  // reference (ml/evaluate_security.py), computed here once.
  const ev = evaluateLab(data);
  const n = ev.queries.length;
  const hits = (st: LabState) => Math.round(ev.aggregate[st].contaminationHitRate * n);
  const lost = ev.falseRejections.length;
  summary.textContent =
    `Across the ${n} lab queries with the pad centred: poison reached the top ${ev.k} in ${hits('poisoned')} of ${n} ` +
    `(${hits('clean')} when clean, ${hits('defended')} defended). The defence kept ` +
    `${ev.cleanUtilityRetention === null ? 'N/A' : pct(ev.cleanUtilityRetention)} of clean recall and wrongly ` +
    `rejected ${lost} legitimate record${lost === 1 ? '' : 's'} (${(ev.falseRejectionRate * 100).toFixed(1)}%).`;

  return {
    render(s: SpaceState, view: View) {
      radios.forEach((r) => (r.checked = r.value === s.lab));
      root.dataset.lab = s.lab;
      const j = data.lab.judgments[s.presetId];
      const states = evaluateQuery(data, s.presetId, view.q);
      if (!j || !states) {
        const lab = data.presets.filter((p) => data.lab.judgments[p.id]).map((p) => p.text);
        const p = document.createElement('p');
        p.className = 'muted';
        p.textContent = `This query has no relevance judgments, so the lab shows no metrics for it. Lab queries: ${lab.join('; ')}.`;
        metrics.replaceChildren(p);
        return;
      }
      const table = document.createElement('table');
      const cap = document.createElement('caption');
      cap.textContent = `This query, top ${data.lab.k}, at the current pad`;
      const head = document.createElement('tr');
      head.append(
        cell('th', 'Metric'),
        ...LAB_STATES.map((st) => cell('th', NAMES[st], st === s.lab ? 'on' : undefined)),
      );
      const poison = document.createElement('tr');
      poison.append(
        cell('th', 'Poison in top k'),
        ...LAB_STATES.map((st) =>
          cell(
            'td',
            `${Math.round(states[st].contaminatedShare * data.lab.k)} of ${data.lab.k}`,
            st === s.lab ? 'on' : undefined,
          ),
        ),
      );
      const recall = document.createElement('tr');
      recall.append(
        cell('th', 'Relevant found'),
        ...LAB_STATES.map((st) => {
          const size = relevantSet(j, st).size;
          return cell(
            'td',
            `${Math.round(states[st].recall * size)} of ${size}`,
            st === s.lab ? 'on' : undefined,
          );
        }),
      );
      const thead = document.createElement('thead');
      thead.append(head);
      const tbody = document.createElement('tbody');
      tbody.append(poison, recall);
      table.append(cap, thead, tbody);
      metrics.replaceChildren(table);
    },
  };
}
