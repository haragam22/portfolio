// Whole-file downloads with progress, so the film plays from memory (a scroll or a step never waits
// on the network) and the sound question can say how far the download has got (owner 2026-12-14).

/** Download `url` whole, reporting bytes as they arrive; `total` is 0 when the server sends no length. */
export async function fetchWhole(url: string, on: (loaded: number, total: number) => void): Promise<Blob> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const total = Number(r.headers.get('content-length')) || 0;
  const type = r.headers.get('content-type') ?? 'video/mp4';
  on(0, total);
  if (!r.body) {
    const b = await r.blob();
    on(b.size, b.size);
    return b;
  }
  const reader = r.body.getReader();
  const parts: BlobPart[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.byteLength;
    on(loaded, total);
  }
  on(loaded, total || loaded);
  return new Blob(parts, { type });
}

/** Progress over a fixed set of files: null until every file has reported a size, then 0..1. */
export function createProgress(keys: readonly string[]) {
  const seen = new Map<string, [number, number]>();
  return {
    update(key: string, loaded: number, total: number) {
      seen.set(key, [loaded, total]);
    },
    fraction(): number | null {
      let l = 0;
      let t = 0;
      for (const k of keys) {
        const s = seen.get(k);
        if (!s || !s[1]) return null;
        l += Math.min(s[0], s[1]);
        t += s[1];
      }
      return t ? l / t : null;
    },
  };
}
