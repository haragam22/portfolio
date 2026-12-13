import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { projectSchema } from '../../src/lib/projectSchema';
import { isSafeExternal } from '../../src/lib/links';

// Gate (Phase 0/2): every case study validates, is approved, and links only to https/mailto.

const dir = join(process.cwd(), 'content', 'projects');
const files = readdirSync(dir).filter((f) => f.endsWith('.md'));

function frontmatter(file: string): unknown {
  const raw = readFileSync(join(dir, file), 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!m?.[1]) throw new Error(`${file}: no frontmatter`);
  return parseYaml(m[1]);
}

describe('content/projects', () => {
  it('has the six flagships, three per side', () => {
    const data = files.map((f) => projectSchema.parse(frontmatter(f)));
    const flagships = data.filter((d) => d.flagship);
    expect(flagships).toHaveLength(6);
    expect(flagships.filter((d) => d.side === 'build')).toHaveLength(3);
    expect(flagships.filter((d) => d.side === 'break')).toHaveLength(3);
  });

  it.each(files)('%s validates, id matches filename, approved, no TBC', (file) => {
    const data = projectSchema.parse(frontmatter(file));
    expect(`${data.id}.md`).toBe(file);
    expect(data.draft).toBe(false);
    expect(readFileSync(join(dir, file), 'utf8')).not.toMatch(/\bTBC\b|TODO|lorem/i);
  });

  it.each(files)('%s: every number in the signal line appears in its Results section', (file) => {
    const data = projectSchema.parse(frontmatter(file));
    if (!data.signal) return;
    const raw = readFileSync(join(dir, file), 'utf8');
    const results = /## Results[\s\S]*?(?=\n## |$)/.exec(raw)?.[0] ?? '';
    const numbers = data.signal.match(/\d+(?:[./]\d+)?%?/g) ?? [];
    expect(numbers.length).toBeGreaterThan(0);
    for (const n of numbers) expect(results, `${file}: ${n}`).toContain(n);
  });

  it('rejects a non-https link', () => {
    const bad = { ...(frontmatter(files[0] ?? '') as object), links: { github: 'javascript:alert(1)' } };
    expect(projectSchema.safeParse(bad).success).toBe(false);
  });
});

describe('isSafeExternal', () => {
  it.each(['https://github.com/haragam22', 'mailto:haragam.22@gmail.com'])('allows %s', (u) => {
    expect(isSafeExternal(u)).toBe(true);
  });
  it.each(['http://x.com', 'javascript:alert(1)', 'data:text/html,x', '//evil.com', 'ftp://x', ''])(
    'refuses %s',
    (u) => {
      expect(isSafeExternal(u)).toBe(false);
    },
  );
});
