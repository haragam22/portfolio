// Allowlisted prompt parser (technical.md §2, prompt bar). Input is data: it is never executed,
// never rendered as HTML, and only maps onto the fixed Command union below.

export const MAX_INPUT = 200;
const MAX_SEARCH = 80;
const MAX_ECHO = 40;

export type ResumeVersion = 'genai' | 'mlsec';

export type Command =
  | { name: 'help' }
  | { name: 'whoami' }
  | { name: 'work' }
  | { name: 'contact' }
  | { name: 'hire' }
  | { name: 'clear' }
  | { name: 'open'; id: string }
  | { name: 'resume'; version: ResumeVersion }
  | { name: 'search'; text: string };

export type ParseResult = { ok: true; command: Command } | { ok: false; error: string };

const BARE = ['help', 'whoami', 'work', 'contact', 'hire', 'clear'] as const;
type Bare = (typeof BARE)[number];
const isBare = (w: string): w is Bare => (BARE as readonly string[]).includes(w);

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

const fail = (error: string): ParseResult => ({ ok: false, error });

export function parse(input: string, projectIds: readonly string[]): ParseResult {
  if (input.length > MAX_INPUT) return fail(`Too long. Keep it under ${MAX_INPUT} characters.`);
  if (CONTROL.test(input)) return fail('That input has control characters. Type help.');
  const words = input.trim().split(/\s+/).filter(Boolean);
  const [head, ...args] = words;
  if (!head) return fail('Type a command, or help to see them all.');
  const word = head.toLowerCase();

  if (isBare(word)) {
    if (args.length) return fail(`${word} takes no arguments.`);
    return { ok: true, command: { name: word } };
  }
  if (word === 'open') {
    if (args.length !== 1) return fail('Usage: open <project>. Try: open karigar');
    const id = (args[0] ?? '').toLowerCase();
    if (!projectIds.includes(id)) return fail(`No project called "${id.slice(0, MAX_ECHO)}". Type work.`);
    return { ok: true, command: { name: 'open', id } };
  }
  if (word === 'resume') {
    if (args.length > 1) return fail('Usage: resume [genai|mlsec]');
    // ML security by default, like the nav button (spec §5.2).
    const v = (args[0] ?? 'mlsec').toLowerCase();
    if (v !== 'genai' && v !== 'mlsec') return fail('Usage: resume [genai|mlsec]');
    return { ok: true, command: { name: 'resume', version: v } };
  }
  if (word === 'search') {
    const text = args.join(' ');
    if (!text) return fail('Usage: search <words>');
    if (text.length > MAX_SEARCH) return fail(`Search is limited to ${MAX_SEARCH} characters.`);
    return { ok: true, command: { name: 'search', text } };
  }
  return fail(`Unknown command "${word.slice(0, MAX_ECHO)}". Type help.`);
}
