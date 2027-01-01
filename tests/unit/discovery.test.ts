import { expect, it, vi } from 'vitest';
import { source, once, clean, observe } from '../../src/lib/analytics';
import { graph } from '../../src/lib/discovery';
it('keeps untrusted attribution and JSON out of markup', () => {
  expect(source('', new URLSearchParams())).toBe('direct');
  expect(source('https://chatgpt.com.evil.org', new URLSearchParams())).toBe('other');
  expect(source('https://www.perplexity.ai/search', new URLSearchParams())).toBe('perplexity');
  expect(source('', new URLSearchParams('utm_source=linkedin'))).toBe('linkedin');
  expect(clean('https://www.haragam.dev/about?q=secret#private')).toBe('https://www.haragam.dev/about');
  const data = graph(new URL('https://www.haragam.dev/'), '</script>', 'test', []);
  expect(data).not.toContain('<');
  expect(JSON.parse(data)['@graph'][2].name).toBe('</script>');
});
it('counts a goal once per target', () => {
  const events: string[] = [];
  const send = once((name, id) => events.push(name + id));
  send('project_open', 'karigar');
  send('project_open', 'karigar');
  send('project_open', 'anchor');
  expect(events).toEqual(['project_openkarigar', 'project_openanchor']);
});

it('observes only the canonical project, deduplicates drawer and film signals', () => {
  const doc = Object.assign(new EventTarget(), {
    querySelector: (selector: string) =>
      selector.startsWith('link') ? { href: 'https://www.haragam.dev/work/anchor' } : null,
  });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('location', new URL('https://www.haragam.dev/work/private'));
  vi.stubGlobal('addEventListener', vi.fn());
  try {
    const sink = vi.fn();
    observe(sink);
    doc.dispatchEvent(new CustomEvent('project_open', { detail: 'anchor' }));
    doc.dispatchEvent(new Event('film_start'));
    doc.dispatchEvent(new Event('film_start'));
    expect(sink.mock.calls).toEqual([
      ['project_open', 'anchor'],
      ['film_start', ''],
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([
  ['https://chatgpt.com/', 'chatgpt'],
  ['https://claude.ai/', 'claude'],
  ['https://gemini.google.com/', 'gemini'],
  ['https://copilot.microsoft.com/', 'copilot'],
  ['https://www.google.co.in/', 'google'],
  ['https://www.bing.com/', 'bing'],
  ['https://github.com/', 'github'],
  ['https://www.linkedin.com/', 'linkedin'],
  ['https://www.haragam.dev/work', 'other'],
  ['https://notgoogle.com/', 'other'],
])('attributes only recognized referral hosts %s', (ref, provider) => {
  expect(source(ref, new URLSearchParams())).toBe(provider);
});
