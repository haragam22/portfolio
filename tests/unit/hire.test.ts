import { describe, expect, it, vi } from 'vitest';
import { DESCRIPTION_MAX, DESCRIPTION_MIN, validate } from '../../src/features/hire/validate';
import { ENDPOINT, MIN_FILL_MS, submitEnquiry } from '../../src/features/hire/submit';

// Gate (Phase 2): validation, honeypot, minimum fill time, sent only on a success response.

const good = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  phone: '',
  need: 'agent',
  extent: 'mvp',
  timeline: '',
  budget: '',
  description: 'We need an agent that reads invoices and files them.',
};

describe('validate', () => {
  it('accepts a complete enquiry and trims fields', () => {
    const r = validate({ ...good, name: '  Asha Rao ' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.name).toBe('Asha Rao');
  });

  it.each([
    ['name', ''],
    ['name', 'x'.repeat(101)],
    ['email', 'not-an-email'],
    ['email', 'a@b'],
    ['email', `${'a'.repeat(250)}@x.com`],
    ['need', 'hack the planet'],
    ['need', ''],
    ['extent', 'forever'],
    ['timeline', 'yesterday'],
    ['budget', '1000000'],
    ['phone', 'call me maybe'],
    ['phone', '1'.repeat(31)],
  ])('rejects %s = %j', (field, value) => {
    const r = validate({ ...good, [field]: value });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toContain(field);
  });

  it('enforces description length after trimming', () => {
    expect(validate({ ...good, description: ` ${'a'.repeat(DESCRIPTION_MIN - 1)} ` }).ok).toBe(false);
    expect(validate({ ...good, description: 'a'.repeat(DESCRIPTION_MIN) }).ok).toBe(true);
    expect(validate({ ...good, description: 'a'.repeat(DESCRIPTION_MAX) }).ok).toBe(true);
    expect(validate({ ...good, description: 'a'.repeat(DESCRIPTION_MAX + 1) }).ok).toBe(false);
  });

  it('accepts optional phone, timeline and budget when valid', () => {
    expect(
      validate({ ...good, phone: '+91 98-7654 (321)', timeline: 'flexible', budget: 'under-50k' }).ok,
    ).toBe(true);
  });

  it.each([
    ['description', ' '.repeat(5) + '​'.repeat(20)],
    ['description', '\u0000'.repeat(25)],
    ['name', '​'],
    ['phone', '------'],
    ['email', 'a@b.co,evil'],
    ['email', '"<script>"@x.co'],
  ])('rejects content-free or spoofing input: %s = %j', (field, value) => {
    const r = validate({ ...good, [field]: value });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toContain(field);
  });

  it('strips bidi overrides and zero-width characters instead of passing them on', () => {
    const r = validate({ ...good, name: '‮Asha​ Rao' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.name).toBe('Asha Rao');
  });

  it('keeps newlines in the description', () => {
    const r = validate({ ...good, description: 'Line one of the brief.\nLine two of the brief.' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.description).toContain('\n');
  });

  it('keeps ordinary Unicode text such as Hindi and accents', () => {
    const r = validate({
      ...good,
      name: 'हरअगम Zoë',
      description: 'एक छोटा वेब ऐप चाहिए जो दुकान के ऑर्डर ट्रैक करे।',
    });
    expect(r.ok).toBe(true);
  });

  it('ignores unknown keys like __proto__', () => {
    const input = JSON.parse('{"__proto__": {"polluted": true}}') as Record<string, string>;
    const r = validate({ ...good, ...input });
    expect(r.ok).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

function okValue() {
  const r = validate(good);
  if (!r.ok) throw new Error('fixture invalid');
  return r.value;
}

describe('submitEnquiry', () => {
  const base = { startedAt: 0, now: MIN_FILL_MS + 1, key: 'test-key', honeypot: '' };

  it('posts JSON to Web3Forms and reports sent only on success:true', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    const out = await submitEnquiry({ ...base, value: okValue(), fetchImpl });
    expect(out).toEqual({ status: 'sent' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe('POST');
    const body = JSON.parse(String(init.body)) as Record<string, string>;
    expect(body.access_key).toBe('test-key');
    expect(body.email).toBe('asha@example.com');
    expect(body.message).toBe(good.description);
  });

  it('reports a service error on a 200 with success:false', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ success: false }), { status: 200 }));
    expect(await submitEnquiry({ ...base, value: okValue(), fetchImpl })).toEqual({
      status: 'error',
      reason: 'service',
    });
  });

  it('reports a service error on HTTP 500 and on non-JSON bodies', async () => {
    const f1 = vi.fn(async () => new Response('oops', { status: 500 }));
    expect(await submitEnquiry({ ...base, value: okValue(), fetchImpl: f1 })).toEqual({
      status: 'error',
      reason: 'service',
    });
    const f2 = vi.fn(async () => new Response('<html>', { status: 200 }));
    expect(await submitEnquiry({ ...base, value: okValue(), fetchImpl: f2 })).toEqual({
      status: 'error',
      reason: 'service',
    });
  });

  it('reports a network error when fetch throws', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await submitEnquiry({ ...base, value: okValue(), fetchImpl })).toEqual({
      status: 'error',
      reason: 'network',
    });
  });

  it('blocks a filled honeypot without calling the service', async () => {
    const fetchImpl = vi.fn();
    expect(await submitEnquiry({ ...base, honeypot: 'bot', value: okValue(), fetchImpl })).toEqual({
      status: 'blocked',
      reason: 'honeypot',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('blocks submissions faster than the minimum fill time', async () => {
    const fetchImpl = vi.fn();
    expect(MIN_FILL_MS).toBeGreaterThanOrEqual(3000);
    expect(await submitEnquiry({ ...base, now: MIN_FILL_MS - 1, value: okValue(), fetchImpl })).toEqual({
      status: 'blocked',
      reason: 'too-fast',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('refuses to send without an access key', async () => {
    const fetchImpl = vi.fn();
    expect(await submitEnquiry({ ...base, key: '  ', value: okValue(), fetchImpl })).toEqual({
      status: 'error',
      reason: 'config',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
