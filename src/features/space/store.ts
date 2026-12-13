// A tiny store around the SpaceState reducer. Listeners run once per dispatch that changed state.
import { createReducer, type Action, type SpaceContext, type SpaceState } from '../../state';

export interface Store {
  get(): SpaceState;
  dispatch(a: Action): void;
  /** Swap in a state decoded from the URL (back/forward). It is valid by construction. */
  replace(s: SpaceState): void;
  subscribe(fn: (s: SpaceState, prev: SpaceState) => void): () => void;
}

export function createStore(ctx: SpaceContext, initial: SpaceState): Store {
  const reduce = createReducer(ctx);
  let state = initial;
  const listeners = new Set<(s: SpaceState, prev: SpaceState) => void>();
  const set = (next: SpaceState) => {
    if (next === state) return;
    const prev = state;
    state = next;
    listeners.forEach((fn) => fn(state, prev));
  };
  return {
    get: () => state,
    dispatch: (a) => set(reduce(state, a)),
    replace: set,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
