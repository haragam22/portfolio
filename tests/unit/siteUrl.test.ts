import { describe, expect, it } from 'vitest';
import { siteUrl } from '../../src/lib/env';

describe('siteUrl: canonical links and previews use an address that resolves', () => {
  it('prefers SITE_URL, then the Render address, then the planned domain', () => {
    const render = 'https://portfolio-ooqd.onrender.com';
    expect(siteUrl({ SITE_URL: 'https://haragam.dev/', RENDER_EXTERNAL_URL: render })).toBe(
      'https://haragam.dev',
    );
    expect(siteUrl({ SITE_URL: ' ', RENDER_EXTERNAL_URL: render })).toBe(render);
    expect(siteUrl({})).toBe('https://haragam.dev');
  });
  it('uses the production host on Vercel, which comes without https://', () => {
    const env = { VERCEL_PROJECT_PRODUCTION_URL: 'avyakt.vercel.app' };
    expect(siteUrl(env)).toBe('https://avyakt.vercel.app');
    expect(siteUrl({ ...env, SITE_URL: 'https://example.dev' })).toBe('https://example.dev');
  });
  it('refuses anything that is not a plain https address', () => {
    for (const bad of ['http://haragam.dev', 'haragam.dev', 'https://haragam.dev/x', 'javascript:alert(1)'])
      expect(() => siteUrl({ SITE_URL: bad }), bad).toThrow();
  });
});
