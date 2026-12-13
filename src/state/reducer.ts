// Pure reducer over SpaceState. Invalid actions return the same state object (no re-render).
import type { RecordMeta, SpaceData } from '../engine/semantic';
import {
  AUTOPILOT_STATES,
  DRAWER_TABS,
  LAB_STATES,
  type Action,
  type SpaceContext,
  type SpaceState,
} from './types';

export function contextFrom(
  data: Pick<SpaceData, 'presets'> & { records: Pick<RecordMeta, 'id'>[] },
  legs: readonly string[] = [],
): SpaceContext {
  return { presets: data.presets.map((p) => p.id), ids: new Set(data.records.map((r) => r.id)), legs };
}

export function defaultState(ctx: SpaceContext): SpaceState {
  return {
    presetId: ctx.presets[0] ?? '',
    steer: [0, 0],
    lab: 'clean',
    selectedId: null,
    drawerTab: 'case',
    storyLeg: null,
    autopilot: 'off',
    flight: false,
  };
}

/** A pad coordinate, or null when it is not a finite number. Clamped to [-1, 1], never -0. */
export function padValue(x: unknown): number | null {
  if (typeof x !== 'number' || !Number.isFinite(x)) return null;
  const c = Math.min(1, Math.max(-1, x));
  return c === 0 ? 0 : c;
}

export function createReducer(ctx: SpaceContext) {
  return function reduce(s: SpaceState, a: Action): SpaceState {
    switch (a.type) {
      case 'preset':
        return ctx.presets.includes(a.id) && a.id !== s.presetId ? { ...s, presetId: a.id } : s;
      case 'steer': {
        const x = padValue(a.value?.[0]);
        const y = padValue(a.value?.[1]);
        if (x === null || y === null || (x === s.steer[0] && y === s.steer[1])) return s;
        return { ...s, steer: [x, y] };
      }
      case 'lab':
        return LAB_STATES.includes(a.value) && a.value !== s.lab ? { ...s, lab: a.value } : s;
      case 'select':
        if (a.id === s.selectedId) return s;
        return a.id === null || ctx.ids.has(a.id) ? { ...s, selectedId: a.id } : s;
      case 'drawerTab':
        return DRAWER_TABS.includes(a.value) && a.value !== s.drawerTab ? { ...s, drawerTab: a.value } : s;
      case 'leg':
        if (a.id === s.storyLeg) return s;
        if (a.id === null) return { ...s, storyLeg: null, autopilot: 'off' }; // Your turn
        return ctx.legs.includes(a.id) ? { ...s, storyLeg: a.id, flight: false } : s;
      case 'autopilot':
        if (!AUTOPILOT_STATES.includes(a.value) || a.value === s.autopilot) return s;
        if (a.value !== 'off' && s.storyLeg === null) return s; // nothing to play in Your turn
        return { ...s, autopilot: a.value };
      case 'flight':
        if (typeof a.value !== 'boolean' || a.value === s.flight) return s;
        if (a.value && s.storyLeg !== null) return s; // free flight only in Your turn
        return { ...s, flight: a.value };
      case 'reset':
        return defaultState(ctx);
      default:
        return s;
    }
  };
}
