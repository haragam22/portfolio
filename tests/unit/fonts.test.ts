import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The film's serif is self-hosted (CSP font-src 'self'); spec §5.1.

describe('site fonts', () => {
  it.each(['roman', 'italic', 'bold'])('ships domitian-%s.woff2 under 60 KB', (w) => {
    const s = statSync(`src/styles/fonts/domitian-${w}.woff2`);
    expect(s.size).toBeGreaterThan(0);
    expect(s.size).toBeLessThan(60 * 1024);
  });

  it('ships the OFL licence beside the fonts', () => {
    expect(readFileSync('src/styles/fonts/OFL.txt', 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
  });

  it('no longer loads Instrument Sans', () => {
    expect(readFileSync('src/styles/global.css', 'utf8')).not.toMatch(/instrument-sans/i);
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies).not.toHaveProperty('@fontsource/instrument-sans');
  });

  it('declares the three Domitian faces with font-display swap', () => {
    const css = readFileSync('src/styles/global.css', 'utf8');
    const faces = css.match(/@font-face\s*{[^}]*}/g) ?? [];
    const domitian = faces.filter((f) => /font-family:\s*'Domitian'/.test(f));
    expect(domitian).toHaveLength(3);
    for (const f of domitian) expect(f).toMatch(/font-display:\s*swap/);
  });
});
