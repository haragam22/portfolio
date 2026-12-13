// Shared test helper: the committed public/data files, raw and parsed.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSpace, type RawSpace } from '../../src/engine/semantic';

export const DATA_DIR = join(process.cwd(), 'public', 'data');
export const NAMES = [
  'manifest',
  'records',
  'embeddings',
  'projection',
  'steering',
  'queries',
  'lab-fixtures',
  'story',
] as const;

export function dataText(name: string): string {
  return readFileSync(join(DATA_DIR, `${name}.json`), 'utf8');
}

/** A fresh deep copy each call, so tests can mutate it. */
export function rawSpace(): RawSpace {
  return Object.fromEntries(NAMES.map((n) => [n, JSON.parse(dataText(n))])) as RawSpace;
}

export function space() {
  return parseSpace(rawSpace());
}

/** Narrow away undefined in tests (the lint config forbids `!`). Throws so a miss fails loudly. */
export function must<T>(x: T | undefined | null, what = 'value'): T {
  if (x === undefined || x === null) throw new Error(`missing ${what}`);
  return x;
}
