// URL codec (archive/technical-dots.md §3): ?q=<preset>&steer=<x>,<y>&lab=<state>&sel=<id>#leg-<id>
// Allowlist parse: unknown keys ignored, numbers clamped to [-1, 1] and rounded to 2 decimals,
// ids must exist, anything invalid falls back to the default for that field.
import { defaultState, padValue } from './reducer';
import { LAB_STATES, type LabState, type SpaceContext, type SpaceState } from './types';

const MAX_VALUE = 200;
const NUMBER = /^-?\d{1,3}(\.\d{1,6})?$/;
const LEG_HASH = /^#leg-([a-z0-9-]{1,64})$/;

/** Rounded to 2 decimals, the precision the URL carries. */
export function roundPad(x: number): number {
  const r = Math.round(x * 100) / 100;
  return r === 0 ? 0 : r;
}

function parsePad(v: string): number | null {
  if (!NUMBER.test(v)) return null;
  const n = padValue(Number(v));
  return n === null ? null : roundPad(n);
}

function get(params: URLSearchParams, key: string): string | null {
  const v = params.get(key);
  return v !== null && v.length <= MAX_VALUE ? v : null;
}

/** Never throws; the result is always a valid SpaceState for `ctx`. */
export function decodeUrl(search: string, hash: string, ctx: SpaceContext): SpaceState {
  const s = defaultState(ctx);
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(typeof search === 'string' ? search : '');
  } catch {
    return s;
  }
  const q = get(params, 'q');
  if (q !== null && ctx.presets.includes(q)) s.presetId = q;

  const steer = get(params, 'steer');
  if (steer !== null) {
    const parts = steer.split(',');
    if (parts.length === 2) {
      const x = parsePad(parts[0] ?? '');
      const y = parsePad(parts[1] ?? '');
      if (x !== null && y !== null) s.steer = [x, y];
    }
  }

  const lab = get(params, 'lab');
  if (lab !== null && (LAB_STATES as readonly string[]).includes(lab)) s.lab = lab as LabState;

  const sel = get(params, 'sel');
  if (sel !== null && ctx.ids.has(sel)) s.selectedId = sel;

  const m = typeof hash === 'string' ? LEG_HASH.exec(hash) : null;
  const leg = m?.[1];
  if (leg !== undefined && ctx.legs.includes(leg)) s.storyLeg = leg;
  return s;
}

function fmt(x: number): string {
  return String(roundPad(padValue(x) ?? 0));
}

/** Only fields that differ from the defaults are written, so the plain URL stays plain. */
export function encodeUrl(state: SpaceState, ctx: SpaceContext): { search: string; hash: string } {
  const d = defaultState(ctx);
  const params = new URLSearchParams();
  if (state.presetId !== d.presetId && ctx.presets.includes(state.presetId)) params.set('q', state.presetId);
  const sx = fmt(state.steer[0]);
  const sy = fmt(state.steer[1]);
  if (sx !== '0' || sy !== '0') params.set('steer', `${sx},${sy}`);
  if (state.lab !== d.lab && (LAB_STATES as readonly string[]).includes(state.lab))
    params.set('lab', state.lab);
  if (state.selectedId !== null && ctx.ids.has(state.selectedId)) params.set('sel', state.selectedId);
  const search = params.toString();
  const hash = state.storyLeg !== null && ctx.legs.includes(state.storyLeg) ? `#leg-${state.storyLeg}` : '';
  return { search: search ? `?${search}` : '', hash };
}
