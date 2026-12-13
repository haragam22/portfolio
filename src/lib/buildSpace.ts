// Build time only (Astro frontmatter): the committed public/data, validated exactly like the
// browser does, for prerendering the 2D map. Never imported by client code.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSpace, type RawSpace, type SpaceData } from '../engine/semantic';

const NAMES = [
  'manifest',
  'records',
  'embeddings',
  'projection',
  'steering',
  'queries',
  'lab-fixtures',
  'story',
] as const;
let cached: SpaceData | null = null;

export function buildSpace(): SpaceData {
  cached ??= parseSpace(
    Object.fromEntries(
      NAMES.map((n) => [
        n,
        JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', `${n}.json`), 'utf8')),
      ]),
    ) as RawSpace,
  );
  return cached;
}
