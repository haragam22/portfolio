import { CONTACT } from '../../lib/site';
import { submitEnquiry, type SubmitOutcome } from './submit';
import { validate, type Field } from './validate';

// DOM wiring for /work-with-me. Every message is set with textContent; nothing the
// visitor typed is ever rendered back as HTML.

const FIELDS: Field[] = ['name', 'email', 'phone', 'need', 'extent', 'timeline', 'budget', 'description'];

function message(o: SubmitOutcome): string {
  if (o.status === 'sent') return 'Sent. Thank you, I will reply by email.';
  if (o.status === 'blocked' && o.reason === 'too-fast')
    return 'That was quick. Please check the details, then send again.';
  return `Your enquiry did not go through. Please try again, or email ${CONTACT.email}.`;
}

export function mountHire(key: string, root: Document = document): void {
  const form = root.querySelector<HTMLFormElement>('[data-hire-form]');
  const status = root.querySelector<HTMLElement>('[data-hire-status]');
  const button = root.querySelector<HTMLButtonElement>('[data-hire-submit]');
  if (!form || !status || !button) return;
  const startedAt = Date.now();
  let busy = false;
  button.disabled = false; // the button ships disabled; only a working script enables it

  const desc = form.querySelector<HTMLTextAreaElement>('textarea[name="description"]');
  const counter = form.querySelector<HTMLElement>('[data-counter]');
  desc?.addEventListener('input', () => {
    if (counter) counter.textContent = String(desc.value.length);
  });

  const showErrors = (errors: Partial<Record<Field, string>>) => {
    for (const f of FIELDS) {
      const msg = errors[f] ?? '';
      const slot = form.querySelector<HTMLElement>(`[data-err="${f}"]`);
      if (slot) slot.textContent = msg;
      const control = form.querySelector<HTMLElement>(`[name="${f}"]`);
      const group = control?.closest('fieldset');
      if (group) group.dataset.invalid = msg ? 'true' : 'false';
      else if (control) control.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    const first = FIELDS.find((f) => errors[f]);
    if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const data: Record<string, string> = {};
    for (const [k, v] of new FormData(form)) if (typeof v === 'string') data[k] = v;

    const r = validate(data);
    if (!r.ok) {
      showErrors(r.errors);
      status.dataset.state = 'invalid';
      status.textContent = 'Please fix the highlighted fields.';
      return;
    }
    showErrors({});

    busy = true;
    button.disabled = true;
    button.textContent = 'Sending';
    status.dataset.state = 'sending';
    status.textContent = 'Sending your enquiry.';

    const outcome = await submitEnquiry({
      value: r.value,
      honeypot: data.website ?? '',
      startedAt,
      now: Date.now(),
      key,
      fetchImpl: (...args) => fetch(...args),
    });

    busy = false;
    button.disabled = false;
    button.textContent = 'Send enquiry';
    status.dataset.state = outcome.status;
    status.textContent = message(outcome);
    if (outcome.status === 'sent') form.reset();
    if (counter && outcome.status === 'sent') counter.textContent = '0';
  });
}
