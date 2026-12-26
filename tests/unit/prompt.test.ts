import { describe, expect, it } from 'vitest';
import { MAX_INPUT, parse } from '../../src/features/prompt/parse';
import { execute, HELP_LINES } from '../../src/features/prompt/run';

// Gate (Phase 2): prompt parser covers allowlist, malformed input and injection-as-text.

const IDS = ['karigar', 'anchor', 'crescendo-defence'] as const;

describe('prompt parser: allowlist', () => {
  it.each(['help', 'whoami', 'work', 'contact', 'hire', 'clear'])('accepts bare %s', (cmd) => {
    expect(parse(cmd, IDS)).toEqual({ ok: true, command: { name: cmd } });
  });

  // tour and share drove the retired story and map (film site, 2026-12-12).
  it.each(['tour', 'share'])('treats the retired %s as an unknown command', (cmd) => {
    expect(parse(cmd, IDS)).toEqual({ ok: false, error: `Unknown command "${cmd}". Type help.` });
  });

  it('is case- and whitespace-insensitive for the command word', () => {
    expect(parse('   HeLp  ', IDS)).toEqual({ ok: true, command: { name: 'help' } });
  });

  it('opens only known project ids', () => {
    expect(parse('open karigar', IDS)).toEqual({ ok: true, command: { name: 'open', id: 'karigar' } });
    expect(parse('open Crescendo-Defence', IDS)).toEqual({
      ok: true,
      command: { name: 'open', id: 'crescendo-defence' },
    });
    expect(parse('open ../../etc/passwd', IDS).ok).toBe(false);
    expect(parse('open', IDS).ok).toBe(false);
    expect(parse('open karigar extra', IDS).ok).toBe(false);
  });

  it('resume defaults to mlsec (the nav button) and accepts only genai or mlsec', () => {
    expect(parse('resume', IDS)).toEqual({ ok: true, command: { name: 'resume', version: 'mlsec' } });
    expect(parse('resume genai', IDS)).toEqual({ ok: true, command: { name: 'resume', version: 'genai' } });
    expect(parse('resume mlsec', IDS)).toEqual({ ok: true, command: { name: 'resume', version: 'mlsec' } });
    expect(parse('resume pdf', IDS).ok).toBe(false);
  });

  it('search keeps the text as data', () => {
    expect(parse('search  jailbreak   defence ', IDS)).toEqual({
      ok: true,
      command: { name: 'search', text: 'jailbreak defence' },
    });
    expect(parse('search', IDS).ok).toBe(false);
    expect(parse(`search ${'a'.repeat(81)}`, IDS).ok).toBe(false);
  });

  it('rejects arguments on commands that take none', () => {
    expect(parse('help me', IDS).ok).toBe(false);
    expect(parse('clear all', IDS).ok).toBe(false);
  });
});

describe('prompt parser: malformed and hostile input', () => {
  it.each([
    '',
    '   ',
    'rm -rf /',
    'eval(alert(1))',
    'constructor',
    '__proto__',
    'toString',
    'hasOwnProperty',
    '<script>alert(1)</script>',
    'javascript:alert(1)',
  ])('rejects %j', (input) => {
    const r = parse(input, IDS);
    expect(r.ok).toBe(false);
  });

  it('rejects input longer than the cap', () => {
    expect(parse(`help${' '.repeat(MAX_INPUT)}`, IDS).ok).toBe(false);
    expect(parse('x'.repeat(MAX_INPUT + 1), IDS).ok).toBe(false);
  });

  it('rejects control characters', () => {
    expect(parse('help\u0000', IDS).ok).toBe(false);
    expect(parse('help\u001b[2J', IDS).ok).toBe(false);
  });

  it('echoes at most 40 characters of unknown input in the error', () => {
    const r = parse(`zz${'y'.repeat(100)}`, IDS);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.length).toBeLessThan(90);
  });

  it('keeps injection inside search as inert text', () => {
    const r = parse('search <img src=x onerror=alert(1)>', IDS);
    expect(r).toEqual({ ok: true, command: { name: 'search', text: '<img src=x onerror=alert(1)>' } });
    if (r.ok) {
      const eff = execute(r.command);
      expect(eff).toEqual({ kind: 'navigate', href: '/work?q=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E' });
    }
  });
});

describe('prompt effects', () => {
  const nav = (input: string) => {
    const r = parse(input, IDS);
    if (!r.ok) throw new Error(r.error);
    return execute(r.command);
  };

  it('maps commands to internal routes only', () => {
    expect(nav('work')).toEqual({ kind: 'navigate', href: '/work' });
    expect(nav('open anchor')).toEqual({ kind: 'navigate', href: '/work/anchor' });
    expect(nav('resume')).toEqual({ kind: 'navigate', href: '/resume-mlsec.pdf' });
    expect(nav('resume genai')).toEqual({ kind: 'navigate', href: '/resume-genai.pdf' });
    expect(nav('hire')).toEqual({ kind: 'navigate', href: '/work-with-me' });
    expect(nav('clear')).toEqual({ kind: 'clear' });
  });

  it('every navigate href is same-origin', () => {
    for (const input of ['work', 'open karigar', 'resume', 'resume genai', 'hire', 'search x//evil.com']) {
      const eff = nav(input);
      if (eff.kind !== 'navigate') throw new Error('expected navigate');
      expect(eff.href.startsWith('/')).toBe(true);
      expect(eff.href.startsWith('//')).toBe(false);
      expect(new URL(eff.href, 'https://haragam.dev').origin).toBe('https://haragam.dev');
    }
  });

  it('help lists every command and whoami/contact print text', () => {
    expect(nav('help')).toEqual({ kind: 'print', lines: HELP_LINES });
    for (const c of ['whoami', 'work', 'open', 'resume', 'contact', 'hire', 'search', 'clear']) {
      expect(HELP_LINES.some((l) => l.startsWith(c))).toBe(true);
    }
    expect(HELP_LINES.join('\n')).not.toMatch(/\b(tour|share)\b/);
    const who = nav('whoami');
    expect(who.kind).toBe('print');
    const contact = nav('contact');
    expect(contact).toMatchObject({ kind: 'print' });
    if (contact.kind === 'print') {
      expect(contact.lines.join(' ')).toContain('haragam.22@gmail.com');
      expect(contact.lines.join(' ')).not.toMatch(/\+?\d[\d\s-]{8,}/);
    }
  });
});
