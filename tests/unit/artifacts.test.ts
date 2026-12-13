import { readFileSync } from 'node:fs';
// Phase 4: artifact validation and loading. Bad artifacts are rejected; the loader never throws
// and always names the Directory as the fallback.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ArtifactError,
  FALLBACK_ROUTE,
  MAX_FILE_BYTES,
  loadSpace,
  parseSpace,
  sha256Hex,
} from '../../src/engine/semantic';
import { dataText, rawSpace } from './spaceData';

// One record per project plus one per write-up section (public/data/records.json).
const RECORDS = (JSON.parse(readFileSync('public/data/records.json', 'utf8')) as { records: unknown[] })
  .records.length;

type Raw = ReturnType<typeof rawSpace>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe('parseSpace', () => {
  it('accepts the committed artifacts', () => {
    const d = parseSpace(rawSpace());
    expect(d.ids.length).toBe(RECORDS);
    expect(d.dim).toBe(384);
    expect(d.vectors.length).toBe(RECORDS * 384);
    expect(d.presets.map((p) => p.id)).toContain('agent-security');
    expect(d.index.get(d.ids[5] ?? '')).toBe(5);
  });

  const mutations: [string, (r: Raw) => void, RegExp][] = [
    ['wrong schema version', (r) => ((r.records as Any).schema_version = 2), /schema_version/],
    ['dim mismatch', (r) => ((r.embeddings as Any).dim = 3), /dim/],
    ['short vector', (r) => (r.embeddings as Any).vectors[0].pop(), /dim 383/],
    ['non-unit vector', (r) => ((r.embeddings as Any).vectors[0][0] += 0.5), /unit/],
    ['NaN as string', (r) => ((r.embeddings as Any).vectors[1][0] = 'NaN'), /finite/],
    ['null number', (r) => ((r.projection as Any).mean[0] = null), /finite/],
    [
      'duplicate record id',
      (r) => ((r.records as Any).records[1].id = (r.records as Any).records[0].id),
      /duplicate|differ/,
    ],
    ['misaligned ids', (r) => (r.projection as Any).ids.reverse(), /ids differ/],
    ['javascript: route', (r) => ((r.records as Any).records[0].route = 'javascript:alert(1)'), /route/],
    ['external route', (r) => ((r.records as Any).records[0].route = '//evil.example/work/x'), /route/],
    ['bad id chars', (r) => ((r.records as Any).records[0].id = '../etc'), /id/],
    [
      'section outside parent',
      (r) => ((r.records as Any).records[1].id = 'karigar/not-a-section'),
      /section outside parent/,
    ],
    ['huge text', (r) => ((r.records as Any).records[0].text = 'x'.repeat(5000)), /text/],
    ['unknown side', (r) => ((r.records as Any).records[0].side = 'evil'), /side/],
    [
      'unknown parent in preset top',
      (r) => ((r.queries as Any).queries[0].top[0].parent = 'slrai'),
      /unknown parent/,
    ],
    ['missing axis', (r) => (r.steering as Any).axes.pop(), /research and security/],
    ['duplicate axis', (r) => ((r.steering as Any).axes[1].id = 'research'), /duplicate axis/],
    ['strength above 1', (r) => ((r.steering as Any).axes[0].strength = 2), /strength/],
    ['two components', (r) => (r.projection as Any).components.pop(), /3 rows/],
    ['zero scale', (r) => ((r.projection as Any).scale = 0), /scale/],
    ['bad model revision', (r) => ((r.manifest as Any).model.revision = 'main'), /revision/],
    ['records not an array', (r) => ((r.records as Any).records = {}), /array/],
    ['manifest null', (r) => ((r as Any).manifest = null), /object/],
    [
      'duplicate preset',
      (r) => ((r.queries as Any).queries[1].id = (r.queries as Any).queries[0].id),
      /duplicate/,
    ],
  ];
  it.each(mutations)('rejects %s', (_name, mutate, msg) => {
    const r = rawSpace();
    mutate(r);
    expect(() => parseSpace(r)).toThrow(ArtifactError);
    expect(() => parseSpace(r)).toThrow(msg);
  });
});

// --- loader -----------------------------------------------------------------------------------

function serve(overrides: Record<string, string | Response | Error> = {}) {
  const calls: string[] = [];
  const fetchFn = vi.fn(async (url: string) => {
    calls.push(url);
    const name = url.replace('/data/', '').replace('.json', '');
    const o = overrides[name];
    if (o instanceof Error) throw o;
    if (o instanceof Response) return o;
    return new Response(o ?? dataText(name), { status: 200 });
  });
  return { fetchFn, calls };
}

describe('loadSpace', () => {
  afterEach(() => vi.useRealTimers());

  it('loads and validates the committed artifacts', async () => {
    const { fetchFn, calls } = serve();
    const r = await loadSpace(fetchFn);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.ids.length).toBe(RECORDS);
    expect(calls.sort()).toEqual(
      ['manifest', 'records', 'embeddings', 'projection', 'steering', 'queries', 'lab-fixtures', 'story']
        .map((n) => `/data/${n}.json`)
        .sort(),
    );
  });

  it('hashes like Python (sha256 of the exact UTF-8 text)', async () => {
    const manifest = JSON.parse(dataText('manifest'));
    expect(await sha256Hex(dataText('records'))).toBe(manifest.files['records.json']);
  });

  const failures: [string, Record<string, string | Response | Error>, RegExp][] = [
    [
      'a file changed after the manifest',
      { records: dataText('records').replace('Anchor', 'Anch0r') },
      /records: hash/,
    ],
    ['a missing file', { steering: new Response('nope', { status: 404 }) }, /HTTP 404/],
    ['invalid manifest JSON', { manifest: '{not json' }, /invalid JSON/],
    ['a manifest without hashes', { manifest: '{"schema_version":1}' }, /no file hashes/],
    ['a network error', { queries: new TypeError('offline') }, /network error/],
    ['an oversized file', { embeddings: 'x'.repeat(MAX_FILE_BYTES + 1) }, /too large/],
    [
      'a declared oversized file',
      { embeddings: new Response('{}', { headers: { 'content-length': String(MAX_FILE_BYTES + 1) } }) },
      /too large/,
    ],
  ];
  it.each(failures)('falls back to the Directory on %s', async (_n, overrides, reason) => {
    const r = await loadSpace(serve(overrides).fetchFn);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.fallback).toBe(FALLBACK_ROUTE);
      expect(FALLBACK_ROUTE).toBe('/work');
      expect(r.reason).toMatch(reason);
    }
  });

  it('falls back when a file is consistent with a tampered manifest but invalid', async () => {
    const records = JSON.parse(dataText('records'));
    records.records[0].route = 'https://evil.example';
    const text = JSON.stringify(records);
    const manifest = JSON.parse(dataText('manifest'));
    manifest.files['records.json'] = await sha256Hex(text);
    const r = await loadSpace(serve({ records: text, manifest: JSON.stringify(manifest) }).fetchFn);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/route/);
  });

  it('times out instead of hanging', async () => {
    vi.useFakeTimers();
    const fetchFn = (_u: string, init?: RequestInit) =>
      new Promise<Response>((_res, rej) =>
        init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))),
      );
    const p = loadSpace(fetchFn);
    await vi.advanceTimersByTimeAsync(15_000);
    const r = await p;
    expect(r).toEqual({ ok: false, reason: 'timed out', fallback: '/work' });
  });
});
