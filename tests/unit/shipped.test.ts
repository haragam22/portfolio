import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Film site (spec §5.4): the dots, story, map and lab UI are not shipped. Their code stays in the
// repo for later, but no page, layout or component may import it.

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const SHIPPED = ['src/pages', 'src/components', 'src/layouts'].flatMap(walk);
const UNSHIPPED = /(engine\/|\/state(\/|'|")|features\/(space|story|flight)|lib\/buildSpace)/;
const IMPORT = /(?:import\s[^;]*?from\s*|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;

describe('what ships', () => {
  it('has pages to check', () => {
    expect(SHIPPED.length).toBeGreaterThan(5);
  });

  it.each(SHIPPED)('%s imports none of the retired dots code', (file) => {
    const specs = [...readFileSync(file, 'utf8').matchAll(IMPORT)].map((m) => m[1] ?? '');
    expect(specs.filter((s) => UNSHIPPED.test(s))).toEqual([]);
  });

  // The story's maths and handle type stay (the kept 3D map imports them); its page mount is gone.
  it('the /space page and the story mount are gone', () => {
    expect(existsSync('src/pages/space.astro')).toBe(false);
    expect(existsSync('src/features/story/mount.ts')).toBe(false);
  });

  it('/fly exists', () => {
    expect(existsSync('src/pages/fly.astro')).toBe(true);
  });
});
