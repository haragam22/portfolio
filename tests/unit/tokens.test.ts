import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findTokenViolations } from '../support/tokenGuard';

// Gate (Phase 1): the tokens file is the only source of colours and durations.

const TOKENS = 'src/styles/tokens.css';
const tokens = readFileSync(TOKENS, 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const SOURCE_FILES = walk('src')
  .filter((p) => /\.(css|astro|tsx|ts|jsx|js|mjs|svg|html)$/.test(p))
  .filter((p) => p.replace(/\\/g, '/') !== TOKENS);

function reducedMotionBlock(css: string): string {
  const start = css.search(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
  return start < 0 ? '' : css.slice(start);
}

function token(name: string): string {
  const m = tokens.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m?.[1]) throw new Error(`no hex value for ${name}`);
  return m[1].toLowerCase();
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const DURATION_TOKENS = ['--dur-xs', '--dur-sm', '--dur-md', '--dur-lg'];

describe('design tokens', () => {
  it.each([
    '--bg',
    '--bg-2',
    '--line',
    '--line-2',
    '--text',
    '--muted',
    '--faint',
    '--signal',
    '--contam',
    '--defense',
    '--edge',
    '--accent',
    '--on-accent',
  ])('defines colour token %s', (name) => {
    expect(tokens).toMatch(new RegExp(`${name}:\\s*#[0-9a-fA-F]{6}`));
  });

  it.each(['--f-display', '--f-mono'])('defines font token %s', (name) => {
    expect(tokens).toMatch(new RegExp(`${name}:`));
  });

  it.each([...DURATION_TOKENS, '--ease-out', '--ease-io'])('defines motion token %s', (name) => {
    expect(tokens).toMatch(new RegExp(`${name}:`));
  });

  it.each(DURATION_TOKENS)('reduced-motion override sets %s to 0ms', (name) => {
    expect(reducedMotionBlock(tokens)).toMatch(new RegExp(`${name}:\\s*0ms`));
  });

  it('uses the film palette', () => {
    expect(token('--text')).toBe('#ede7dd');
    expect(token('--muted')).toBe('#a8a093');
    expect(token('--accent')).toBe('#ffd08a');
    expect(token('--bg-2')).toBe('#0d0c0b');
    expect(token('--on-accent')).toBe('#111111');
  });

  it.each([
    ['--text', '--bg', 4.5],
    ['--muted', '--bg', 4.5],
    ['--accent', '--bg', 4.5],
    ['--text', '--bg-2', 4.5],
    ['--muted', '--bg-2', 4.5],
    ['--on-accent', '--accent', 4.5],
    ['--edge', '--bg', 3],
  ] as const)('%s on %s has contrast of at least %d', (fg, bg, min) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(min);
  });

  it('has at least one other source file to check', () => {
    expect(SOURCE_FILES.length).toBeGreaterThan(0);
  });

  it.each(SOURCE_FILES)('%s uses tokens instead of colour or duration literals', (file) => {
    expect(findTokenViolations(file, readFileSync(file, 'utf8'))).toEqual([]);
  });
});
