import { describe, expect, it } from 'vitest';
import { assertFormKey } from '../../src/lib/env';

// technical.md §5: the production build fails with a clear message if the form key is empty.

describe('assertFormKey', () => {
  it('throws on Cloudflare Pages when the key is missing or blank', () => {
    expect(() => assertFormKey({ CF_PAGES: '1' })).toThrow(/PUBLIC_WEB3FORMS_KEY/);
    expect(() => assertFormKey({ VERCEL: '1' })).toThrow(/PUBLIC_WEB3FORMS_KEY/);
    expect(() => assertFormKey({ CF_PAGES: '1', PUBLIC_WEB3FORMS_KEY: '   ' })).toThrow(
      /PUBLIC_WEB3FORMS_KEY/,
    );
  });

  it('passes on Cloudflare Pages when the key is set', () => {
    expect(() => assertFormKey({ CF_PAGES: '1', PUBLIC_WEB3FORMS_KEY: 'abc' })).not.toThrow();
  });

  it('throws on Cloudflare Workers Builds (WORKERS_CI=1) when the key is missing', () => {
    expect(() => assertFormKey({ WORKERS_CI: '1' })).toThrow(/PUBLIC_WEB3FORMS_KEY/);
    expect(() => assertFormKey({ WORKERS_CI: '1', PUBLIC_WEB3FORMS_KEY: 'abc' })).not.toThrow();
  });

  it('does not block local or CI builds without the key', () => {
    expect(() => assertFormKey({})).not.toThrow();
  });
});

describe('assertFormKey on Render', () => {
  it('throws on Render (RENDER=true) when the key is missing', () => {
    expect(() => assertFormKey({ RENDER: 'true' })).toThrow(/PUBLIC_WEB3FORMS_KEY/);
    expect(() => assertFormKey({ RENDER: 'true', PUBLIC_WEB3FORMS_KEY: 'abc' })).not.toThrow();
  });
});
