import { parse } from './parse';
import { execute } from './run';

// DOM wiring for the prompt bar. Output is always set with textContent, never as HTML.

export function mountPrompt(root: Document = document): void {
  const section = root.querySelector<HTMLElement>('[data-ids]');
  const form = root.querySelector<HTMLFormElement>('[data-prompt-form]');
  const out = root.querySelector<HTMLOutputElement>('[data-prompt-out]');
  const input = form?.querySelector<HTMLInputElement>('input[name="cmd"]');
  if (!section || !form || !out || !input) return;
  const ids = (section.dataset.ids ?? '').split(' ').filter(Boolean);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = parse(input.value, ids);
    if (!r.ok) {
      out.dataset.state = 'error';
      out.textContent = r.error;
      return;
    }
    const eff = execute(r.command);
    out.dataset.state = 'ok';
    if (eff.kind === 'clear') {
      out.textContent = '';
      input.value = '';
    } else if (eff.kind === 'print') {
      out.textContent = eff.lines.join('\n');
    } else {
      out.textContent = `Opening ${eff.href}`;
      window.location.assign(eff.href);
    }
  });
}
