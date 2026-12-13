import { filterItems, readQuery, type DirItem, type DirQuery } from './filter';

// Progressive enhancement: without JS every project is listed; with JS the form filters
// in place and the query is kept in the URL (?side=&domain=&q=) so links are shareable.

interface Row extends DirItem {
  el: HTMLElement;
}

export function mountDirectory(root: Document = document): void {
  const form = root.querySelector<HTMLFormElement>('[data-dir-form]');
  const list = root.querySelector<HTMLElement>('[data-dir-list]');
  const count = root.querySelector<HTMLElement>('[data-dir-count]');
  const empty = root.querySelector<HTMLElement>('[data-dir-empty]');
  if (!form || !list || !count || !empty) return;

  const rows: Row[] = [...list.querySelectorAll<HTMLElement>('li[data-id]')].map((el) => ({
    el,
    id: el.dataset.id ?? '',
    title: el.dataset.title ?? '',
    side: el.dataset.side === 'break' ? 'break' : 'build',
    domain: el.dataset.domain ?? '',
    text: el.dataset.text ?? '',
  }));
  const domains = [...form.querySelectorAll<HTMLInputElement>('input[name="domain"]')]
    .map((i) => i.value)
    .filter((v) => v !== 'all');

  const setForm = (q: DirQuery) => {
    form
      .querySelectorAll<HTMLInputElement>('input[name="side"]')
      .forEach((i) => (i.checked = i.value === q.side));
    form
      .querySelectorAll<HTMLInputElement>('input[name="domain"]')
      .forEach((i) => (i.checked = i.value === q.domain));
    const search = form.querySelector<HTMLInputElement>('input[name="q"]');
    if (search) search.value = q.q;
  };

  const apply = (q: DirQuery, push: boolean) => {
    const shown = new Set(filterItems(rows, q).map((r) => r.id));
    for (const r of rows) r.el.hidden = !shown.has(r.id);
    // A level (Flagship, Research, Archive) with nothing left after the filter hides its heading too.
    for (const t of list.querySelectorAll<HTMLElement>('[data-tier]'))
      t.hidden = ![...t.querySelectorAll<HTMLElement>('li[data-id]')].some((li) => !li.hidden);
    count.textContent = `${shown.size} ${shown.size === 1 ? 'project' : 'projects'}`;
    empty.hidden = shown.size > 0;
    if (push) {
      const p = new URLSearchParams();
      if (q.side !== 'all') p.set('side', q.side);
      if (q.domain !== 'all') p.set('domain', q.domain);
      if (q.q) p.set('q', q.q);
      const qs = p.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    }
  };

  const fromForm = () => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (typeof v === 'string') p.append(k, v);
    return readQuery(p, domains);
  };

  const initial = readQuery(new URLSearchParams(location.search), domains);
  setForm(initial);
  apply(initial, false);

  form.addEventListener('input', () => apply(fromForm(), true));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    apply(fromForm(), true);
  });
}
