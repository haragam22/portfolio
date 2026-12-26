import { BUDGETS, EXTENTS, NEEDS, TIMELINES, type Enquiry } from './validate';

// Sends a validated enquiry to Web3Forms. "sent" only on a confirmed success response.

export const ENDPOINT = 'https://api.web3forms.com/submit';
export const MIN_FILL_MS = 3000;
export const REQUEST_TIMEOUT_MS = 15000;

export type SubmitOutcome =
  | { status: 'sent' }
  | { status: 'error'; reason: 'network' | 'service' | 'config' }
  | { status: 'blocked'; reason: 'honeypot' | 'too-fast' };

export interface SubmitArgs {
  value: Enquiry;
  honeypot: string;
  startedAt: number;
  now: number;
  key: string;
  fetchImpl: typeof fetch;
}

export async function submitEnquiry(a: SubmitArgs): Promise<SubmitOutcome> {
  if (a.honeypot) return { status: 'blocked', reason: 'honeypot' };
  if (a.now - a.startedAt < MIN_FILL_MS) return { status: 'blocked', reason: 'too-fast' };
  if (!a.key.trim()) return { status: 'error', reason: 'config' };

  const v = a.value;
  const body = {
    access_key: a.key,
    subject: `Work with me: ${NEEDS[v.need]} (${EXTENTS[v.extent]})`,
    from_name: 'haragam.dev',
    name: v.name,
    email: v.email,
    phone: v.phone || 'not given',
    need: NEEDS[v.need],
    extent: EXTENTS[v.extent],
    timeline: v.timeline ? TIMELINES[v.timeline] : 'not given',
    budget: v.budget ? BUDGETS[v.budget] : 'not given',
    message: v.description,
  };

  let res: Response;
  try {
    res = await a.fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { status: 'error', reason: 'network' };
  }
  if (!res.ok) return { status: 'error', reason: 'service' };
  try {
    const json = (await res.json()) as { success?: unknown };
    return json.success === true ? { status: 'sent' } : { status: 'error', reason: 'service' };
  } catch {
    return { status: 'error', reason: 'service' };
  }
}
