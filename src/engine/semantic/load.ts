// Fetch, verify and parse public/data (archive/technical-dots.md §8). Any failure resolves to a fallback
// result: the caller sends the visitor to the Directory instead of the 3D space.
import { ArtifactError, parseSpace, type RawSpace } from './validate';
import type { SpaceData } from './types';

export const DATA_BASE = '/data/';
export const FALLBACK_ROUTE = '/work';
/** Per-file cap. The largest artifact (embeddings) is ~140 KB; this leaves room to grow. */
export const MAX_FILE_BYTES = 2_000_000;
export const LOAD_TIMEOUT_MS = 15_000;
const FILES = [
  'records',
  'embeddings',
  'projection',
  'steering',
  'queries',
  'lab-fixtures',
  'story',
] as const;

export type LoadResult =
  { ok: true; data: SpaceData } | { ok: false; reason: string; fallback: typeof FALLBACK_ROUTE };

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function fetchText(fetchFn: FetchLike, name: string, signal: AbortSignal): Promise<string> {
  const res = await fetchFn(`${DATA_BASE}${name}.json`, { signal, credentials: 'same-origin' });
  if (!res.ok) throw new ArtifactError(`${name}: HTTP ${res.status}`);
  const declared = Number(res.headers.get('content-length'));
  if (declared > MAX_FILE_BYTES) throw new ArtifactError(`${name}: too large`);
  const text = await res.text();
  if (text.length > MAX_FILE_BYTES) throw new ArtifactError(`${name}: too large`);
  return text;
}

function parseJson(text: string, name: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ArtifactError(`${name}: invalid JSON`);
  }
}

/** Never throws. Paths are fixed; nothing from the manifest decides what is fetched. */
export async function loadSpace(fetchFn: FetchLike = (u, i) => fetch(u, i)): Promise<LoadResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), LOAD_TIMEOUT_MS);
  try {
    const manifestText = await fetchText(fetchFn, 'manifest', ctrl.signal);
    const manifest = parseJson(manifestText, 'manifest');
    const hashes =
      typeof manifest === 'object' && manifest !== null ? (manifest as { files?: unknown }).files : undefined;
    if (typeof hashes !== 'object' || hashes === null) throw new ArtifactError('manifest: no file hashes');
    const texts = await Promise.all(
      FILES.map(async (name) => [name, await fetchText(fetchFn, name, ctrl.signal)] as const),
    );
    const raw: Partial<RawSpace> = { manifest };
    for (const [name, text] of texts) {
      const want = (hashes as Record<string, unknown>)[`${name}.json`];
      if (typeof want !== 'string' || (await sha256Hex(text)) !== want) {
        throw new ArtifactError(`${name}: hash does not match manifest`);
      }
      raw[name] = parseJson(text, name);
    }
    return { ok: true, data: parseSpace(raw as RawSpace) };
  } catch (err) {
    const reason =
      err instanceof ArtifactError ? err.message : ctrl.signal.aborted ? 'timed out' : 'network error';
    return { ok: false, reason, fallback: FALLBACK_ROUTE };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves after the page's load event and one frame: artifacts are fetched only once the page
 * has painted, so 200 KB of data never competes with first paint (LCP).
 */
export function afterFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    const go = () => requestAnimationFrame(() => setTimeout(resolve));
    if (document.readyState === 'complete') go();
    else addEventListener('load', go, { once: true });
  });
}
