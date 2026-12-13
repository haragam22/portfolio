import { describe, expect, it } from 'vitest';
import { findTokenViolations } from '../support/tokenGuard';

// The guard must catch every way a colour or duration can sneak past tokens.css.

describe('findTokenViolations', () => {
  it.each([
    ['a.css', 'a { color: #fff; }'],
    ['a.css', 'a { color: rgb(1, 2, 3); }'],
    ['a.css', 'a { color: oklch(0.7 0.1 200); }'],
    ['a.css', 'a { background: color-mix(in srgb, var(--bg), white); }'],
    ['a.css', 'a { color: red; }'],
    ['a.css', 'a { border: 1px solid grey; }'],
    ['a.css', 'a { transition: opacity 300ms ease; }'],
    ['a.css', 'a {\n  transition:\n    opacity\n    0.3s;\n}'],
    ['a.css', 'a { animation-delay: 2s; }'],
    ['b.astro', '<div></div>\n<style>\n  .x { color: white; }\n</style>'],
    ['b.astro', '<div style="transition: transform 200ms"></div>'],
    ['c.tsx', 'const s = { color: "#0a0b0d" };'],
    ['c.ts', 'setTimeout(run, 300);'],
    ['d.svg', '<svg><rect fill="#ff0000"/></svg>'],
    ['a.css', 'a { color: color(display-p3 1 0 0); }'],
    ['c.ts', 'const c = color("red");'],
  ])('flags %s: %s', (file, text) => {
    expect(findTokenViolations(file, text).length).toBeGreaterThan(0);
  });

  it.each([
    ['a.css', 'a { color: var(--text); transition: opacity var(--dur-sm) var(--ease-out); }'],
    ['a.css', '/* #fff red 300ms */ a { color: currentColor; }'],
    ['b.astro', '<a href="#leg-break">Break</a><p>Weighs 18.4 g, gold ring</p>'],
    ['c.ts', 'setTimeout(run, DURATION_MS);'],
    // three.js colours built from CSS tokens read at runtime are not CSS color() literals.
    ['d.tsx', 'const c = new THREE.Color(colors.text);'],
  ])('allows %s: %s', (file, text) => {
    expect(findTokenViolations(file, text)).toEqual([]);
  });
});
