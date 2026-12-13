// Phase 4 gate: the engine (and the state) has no React or Three imports (archive/technical-dots.md §2).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { must } from './spaceData';

const ROOT = process.cwd();
const FORBIDDEN = /^(react|react-dom|three|@react-three\/.+)(\/.*)?$/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|js|mjs)$/.test(f) ? [p] : [];
  });
}

function specifiers(src: string): string[] {
  const out: string[] = [];
  const re =
    /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const m of src.matchAll(re)) out.push(m[1] ?? m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}

describe('engine boundary', () => {
  const engineFiles = [...files(join(ROOT, 'src/engine')), ...files(join(ROOT, 'src/state'))];

  it('finds the engine and state sources', () => {
    expect(engineFiles.length).toBeGreaterThanOrEqual(10);
  });

  it.each(engineFiles.map((f) => relative(ROOT, f)))('%s imports no React or Three', (rel) => {
    const specs = specifiers(readFileSync(join(ROOT, rel), 'utf8'));
    expect(specs.filter((s) => FORBIDDEN.test(s))).toEqual([]);
    // Relative imports must stay inside src/engine or src/state.
    for (const s of specs.filter((x) => x.startsWith('.'))) {
      const target = relative(ROOT, join(ROOT, rel, '..', s)).replaceAll('\\', '/');
      expect(target).toMatch(/^src\/(engine|state)\//);
    }
  });

  it('the specifier scanner catches every import form', () => {
    const src = `import a from 'three';\nimport { b } from "react";\nexport * from '@react-three/fiber';\nconst c = await import('react-dom/client');\nimport 'three/addons';`;
    expect(specifiers(src).filter((s) => FORBIDDEN.test(s))).toHaveLength(5);
  });

  it('ESLint rejects a React or Three import in src/engine and src/state', async () => {
    const eslint = new ESLint({ cwd: ROOT });
    for (const filePath of ['src/engine/semantic/__probe__.ts', 'src/state/__probe__.ts']) {
      const [res] = await eslint.lintText(
        `import * as T from 'three';\nimport { useState } from 'react';\nexport { T, useState };\n`,
        { filePath },
      );
      const hits = must(res, 'lint result').messages.filter((m) => m.ruleId === 'no-restricted-imports');
      expect(hits).toHaveLength(2);
    }
    // A real ESLint run with type information: ~5 s idle, more while the machine is busy (a film
    // render), so Vitest's 5 s default is too tight for it.
  }, 60_000);

  it('the ESLint rule is scoped: rendering code may import Three', async () => {
    const eslint = new ESLint({ cwd: ROOT });
    const [res] = await eslint.lintText(`import * as T from 'three';\nexport { T };\n`, {
      filePath: 'src/scene/__probe__.ts',
    });
    expect(
      must(res, 'lint result').messages.filter((m) => m.ruleId === 'no-restricted-imports'),
    ).toHaveLength(0);
  }, 60_000);
});
