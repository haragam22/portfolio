import { describe, expect, it } from 'vitest';
import { siteUrl } from '../../src/lib/env';

describe('siteUrl: canonical links and previews use an address that resolves', () => {
  it('prefers SITE_URL, then the Render address, then the planned domain', () => {
    const render = 'https://portfolio-ooqd.onrender.com';
    expect(siteUrl({ SITE_URL: 'https://haragam.me/', RENDER_EXTERNAL_URL: render })).toBe(
      'https://haragam.me',
    );
    expect(siteUrl({ SITE_URL: ' ', RENDER_EXTERNAL_URL: render })).toBe(render);
    expect(siteUrl({})).toBe('https://haragam.me');
  });
  it('refuses anything that is not a plain https address', () => {
    for (const bad of ['http://haragam.me', 'haragam.me', 'https://haragam.me/x', 'javascript:alert(1)'])
      expect(() => siteUrl({ SITE_URL: bad }), bad).toThrow();
  });
});
