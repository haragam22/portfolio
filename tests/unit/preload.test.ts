import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProgress, fetchWhole } from '../../src/features/film/preload';

describe('createProgress', () => {
  it('is null until every file has a known size', () => {
    const p = createProgress(['a', 'b']);
    expect(p.fraction()).toBeNull();
    p.update('a', 5, 10);
    expect(p.fraction()).toBeNull();
    p.update('b', 0, 0); // no Content-Length yet
    expect(p.fraction()).toBeNull();
  });
  it('weights by bytes across files and caps each file at its size', () => {
    const p = createProgress(['a', 'b']);
    p.update('a', 10, 10);
    p.update('b', 15, 30);
    expect(p.fraction()).toBeCloseTo(25 / 40);
    p.update('b', 99, 30);
    expect(p.fraction()).toBe(1);
  });
});

describe('fetchWhole', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('reports bytes as they stream and returns the whole file', async () => {
    const chunks = [new Uint8Array([1, 2, 3]), new Uint8Array([4, 5])];
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const ch of chunks) c.enqueue(ch);
        c.close();
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () => new Response(body, { headers: { 'content-length': '5', 'content-type': 'video/mp4' } }),
      ),
    );
    const seen: [number, number][] = [];
    const b = await fetchWhole('/film/act1.mp4', (l, t) => seen.push([l, t]));
    expect(b.size).toBe(5);
    expect(b.type).toBe('video/mp4');
    expect(seen).toEqual([
      [0, 5],
      [3, 5],
      [5, 5],
      [5, 5],
    ]);
  });
  it('fails on an HTTP error, so the caller can fall back', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    );
    await expect(fetchWhole('/film/x.mp4', () => undefined)).rejects.toThrow('404');
  });
});
