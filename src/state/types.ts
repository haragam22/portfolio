// SpaceState: the one typed state that drives the experience (archive/technical-dots.md §3).

export const LAB_STATES = ['clean', 'poisoned', 'defended'] as const;
export type LabState = (typeof LAB_STATES)[number];
export const DRAWER_TABS = ['case', 'why'] as const;
export type DrawerTab = (typeof DRAWER_TABS)[number];
export const AUTOPILOT_STATES = ['playing', 'paused', 'off'] as const;
export type Autopilot = (typeof AUTOPILOT_STATES)[number];

export interface SpaceState {
  presetId: string;
  steer: [number, number]; // pad position, each in [-1, 1]
  lab: LabState;
  selectedId: string | null;
  drawerTab: DrawerTab;
  storyLeg: string | null; // null = Your turn
  autopilot: Autopilot;
  flight: boolean; // free flight (Your turn, desktop)
}

/** What the state may refer to. Everything else is rejected. */
export interface SpaceContext {
  presets: readonly string[]; // first one is the default
  ids: ReadonlySet<string>; // record ids (projects and sections)
  legs: readonly string[]; // story leg ids (Phase 7; empty until then)
}

export type Action =
  | { type: 'preset'; id: string }
  | { type: 'steer'; value: readonly [number, number] }
  | { type: 'lab'; value: LabState }
  | { type: 'select'; id: string | null }
  | { type: 'drawerTab'; value: DrawerTab }
  | { type: 'leg'; id: string | null }
  | { type: 'autopilot'; value: Autopilot }
  | { type: 'flight'; value: boolean }
  | { type: 'reset' };
