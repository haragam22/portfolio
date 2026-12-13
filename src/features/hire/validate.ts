// Work with me form validation (idea.md §5, technical.md §5).

export const NEEDS = {
  agent: 'AI agent or LLM feature',
  web: 'Web app',
  mobile: 'Mobile app',
  backend: 'Backend or API',
  security: 'ML or AI security review',
  other: 'Something else',
} as const;

export const EXTENTS = {
  small: 'Small fix or feature',
  mvp: 'MVP',
  product: 'Full product',
  ongoing: 'Ongoing work',
} as const;

export const TIMELINES = {
  asap: 'As soon as possible',
  '1-3m': 'In 1 to 3 months',
  flexible: 'Flexible',
} as const;

export const BUDGETS = {
  'under-50k': 'Under ₹50,000',
  '50k-2l': '₹50,000 to ₹2,00,000',
  'over-2l': 'Over ₹2,00,000',
  discuss: 'Let’s discuss',
} as const;

export const DESCRIPTION_MIN = 20;
export const DESCRIPTION_MAX = 2000;

export type Field = 'name' | 'email' | 'phone' | 'need' | 'extent' | 'timeline' | 'budget' | 'description';

export interface Enquiry {
  name: string;
  email: string;
  phone: string;
  need: keyof typeof NEEDS;
  extent: keyof typeof EXTENTS;
  timeline: keyof typeof TIMELINES | '';
  budget: keyof typeof BUDGETS | '';
  description: string;
}

export type Validation = { ok: true; value: Enquiry } | { ok: false; errors: Partial<Record<Field, string>> };

// No whitespace, quotes, separators or brackets: rejects "a@b.co,evil" and quoted local parts.
const EMAIL = /^[^\s@,;"<>()[\]\\]+@[^\s@,;"<>()[\]\\]+\.[^\s@,;"<>()[\]\\]{2,}$/;
const PHONE = /^[+0-9 ()-]{6,30}$/;
// Control and invisible format characters (zero-width, bidi overrides), except newline and tab.
const INVISIBLE = /(?![\n\t])[\p{Cc}\p{Cf}]/gu;

const has = <T extends object>(table: T, key: string): key is Extract<keyof T, string> =>
  Object.prototype.hasOwnProperty.call(table, key);

export function validate(input: Readonly<Record<string, string | undefined>>): Validation {
  const get = (k: Field) =>
    (Object.prototype.hasOwnProperty.call(input, k) ? (input[k] ?? '') : '').replace(INVISIBLE, '').trim();
  const errors: Partial<Record<Field, string>> = {};

  const name = get('name');
  if (!name || name.length > 100) errors.name = 'Please enter your name.';

  const email = get('email');
  if (email.length > 254 || !EMAIL.test(email))
    errors.email = 'Please enter an email address I can reply to.';

  const phone = get('phone');
  if (phone && (!PHONE.test(phone) || (phone.match(/\d/g) ?? []).length < 6))
    errors.phone = 'Digits, spaces, +, - and brackets only, or leave it empty.';

  const need = get('need');
  if (!has(NEEDS, need)) errors.need = 'Pick what you need.';

  const extent = get('extent');
  if (!has(EXTENTS, extent)) errors.extent = 'Pick the size of the work.';

  const timeline = get('timeline');
  if (timeline && !has(TIMELINES, timeline)) errors.timeline = 'Pick a timeline or leave it empty.';

  const budget = get('budget');
  if (budget && !has(BUDGETS, budget)) errors.budget = 'Pick a budget or leave it empty.';

  const description = get('description');
  if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
    errors.description = `Describe the project in ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters.`;
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      email,
      phone,
      need: need as Enquiry['need'],
      extent: extent as Enquiry['extent'],
      timeline: timeline as Enquiry['timeline'],
      budget: budget as Enquiry['budget'],
      description,
    },
  };
}
