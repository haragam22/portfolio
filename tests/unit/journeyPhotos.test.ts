import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREDITS } from '../../src/lib/credits';

// The owner's photos in the credits: small, and carrying no location or camera metadata.
const DIR = 'public/credits';

describe('journey photos', () => {
  it('lists twelve photos that exist, each with a description', () => {
    expect(CREDITS.photos).toHaveLength(12);
    for (const p of CREDITS.photos) {
      expect(statSync(join('public', p.src)).isFile(), p.src).toBe(true);
      expect(p.alt.length).toBeGreaterThan(10);
    }
  });

  it('keeps each photo under 250 KB', () => {
    for (const f of readdirSync(DIR)) expect(statSync(join(DIR, f)).size, f).toBeLessThan(250_000);
  });

  it('strips EXIF and XMP (no GPS) from every photo', () => {
    for (const f of readdirSync(DIR)) {
      const b = readFileSync(join(DIR, f));
      expect(b.includes(Buffer.from('EXIF')), `${f} EXIF`).toBe(false);
      expect(b.includes(Buffer.from('Exif')), `${f} Exif`).toBe(false);
      expect(b.includes(Buffer.from('XMP ')), `${f} XMP`).toBe(false);
      expect(b.includes(Buffer.from('GPS')), `${f} GPS`).toBe(false);
    }
  });
});
