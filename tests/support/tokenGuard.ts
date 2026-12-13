// Detects colour and motion values written outside src/styles/tokens.css.
// Used by tests/unit/tokens.test.ts; its own behaviour is pinned by tokenGuard.test.ts.

const COLOUR_FN =
  /#[0-9a-fA-F]{3,8}(?![\w-])|(?<!\.)\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(/i;
const NAMED_COLOUR =
  /:[^;{}]*\b(red|white|black|blue|green|gr[ae]y|orange|yellow|purple|pink|brown|cyan|magenta|silver|gold|navy|teal|maroon|olive|lime|aqua|fuchsia)\b/i;
const CSS_DURATION = /(?<![\w.-])\d+(\.\d+)?m?s\b/;
const JS_TIMER = /\bset(?:Timeout|Interval)\s*\([^)]*,\s*\d/;

function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

/** CSS that a file contributes: whole .css files, or <style> blocks and style="" attributes elsewhere. */
export function cssOf(file: string, text: string): string {
  if (file.endsWith('.css')) return text;
  const blocks = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  const attrs = [...text.matchAll(/style\s*=\s*["']([^"']*)["']/g)].map((m) => m[1]);
  return [...blocks, ...attrs].join('\n');
}

export function findTokenViolations(file: string, raw: string): string[] {
  const text = stripComments(raw);
  const css = cssOf(file, text);
  const found: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (COLOUR_FN.test(line)) found.push(`colour literal: ${line.trim()}`);
    if (JS_TIMER.test(line)) found.push(`timer literal: ${line.trim()}`);
  }
  for (const line of css.split(/\r?\n/)) {
    if (NAMED_COLOUR.test(line)) found.push(`named colour: ${line.trim()}`);
    if (CSS_DURATION.test(line)) found.push(`duration literal: ${line.trim()}`);
  }
  return found;
}
