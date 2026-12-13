// Directory filtering: Build/Break, domain, and plain lexical search (no regex from input).

export type Side = 'build' | 'break';

export interface DirItem {
  id: string;
  title: string;
  side: Side;
  domain: string;
  text: string;
}

export interface DirQuery {
  side: 'all' | Side;
  domain: string;
  q: string;
}

export const MAX_Q = 80;

export function filterItems<T extends DirItem>(items: readonly T[], query: DirQuery): T[] {
  const words = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((it) => {
    if (query.side !== 'all' && it.side !== query.side) return false;
    if (query.domain !== 'all' && it.domain !== query.domain) return false;
    const hay = `${it.title} ${it.domain} ${it.text}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export function readQuery(params: URLSearchParams, domains: readonly string[]): DirQuery {
  const side = params.get('side');
  const domain = params.get('domain') ?? '';
  return {
    side: side === 'build' || side === 'break' ? side : 'all',
    domain: domains.includes(domain) ? domain : 'all',
    q: (params.get('q') ?? '').trim().slice(0, MAX_Q),
  };
}
