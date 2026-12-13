// Runtime shape of public/data after validation (archive/technical-dots.md §8). Pure data: no React, no Three.

export type Side = 'build' | 'break';
export type Domain = 'builds' | 'security-networks' | 'legal-ai';

export interface RecordMeta {
  id: string;
  parent: string;
  kind: 'project' | 'section';
  title: string;
  heading: string;
  side: Side;
  domain: Domain;
  flagship: boolean;
  route: string;
  text: string;
}

export interface Axis {
  id: 'research' | 'security';
  label: string;
  positiveLabel: string;
  negativeLabel: string;
  vector: Float64Array;
  strength: number;
  enabled: boolean;
  experimental: boolean;
}

export interface Preset {
  id: string;
  text: string;
  lab: boolean;
  vector: Float64Array;
  /** Python's stored ranking (best child per project), kept for parity checks. */
  top: { parent: string; score: number }[];
}

export interface Projection {
  mean: Float64Array; // dim
  components: Float64Array; // 3 × dim, row-major
  scale: number;
  /** Stored PCA coordinates, n × 3 row-major (2D is the first two columns). */
  coords3: Float64Array;
  explainedVarianceRatio: [number, number, number];
}

export interface LabFixture {
  id: string; // lab/<slug>, never a record id
  provenance: 'untrusted' | 'unverified';
  text: string;
  vector: Float64Array;
}

export interface LabData {
  k: number;
  policy: 'verified-only';
  fixtures: LabFixture[];
  /** Owner-approved relevance judgments, by lab preset id. */
  judgments: Record<string, { parents: string[]; fixtures: string[] }>;
}

export interface StoryLeg {
  id: string;
  weight: number; // seconds at autopilot speed
  target: [number, number, number]; // camera look target, scene units (from the projection)
  dist: number; // camera distance, as a share of the fitted wide distance
  kind: 'flagship' | 'scene';
  state: { preset: string | null; lab: 'clean' | 'poisoned' | 'defended'; sel: string | null };
  title: string;
  caption: string | null;
  side: 'Build' | 'Break' | null;
  signal: string | null;
  award: string | null;
}

export interface Story {
  totalSeconds: number; // until Your turn
  legs: StoryLeg[];
}

export interface SpaceData {
  model: { id: string; revision: string; dim: number };
  corpusHash: string;
  dim: number;
  records: RecordMeta[];
  ids: string[];
  index: ReadonlyMap<string, number>;
  /** Parent project of each record, aligned with `ids`. */
  parents: string[];
  /** n × dim, row-major, unit rows. */
  vectors: Float64Array;
  projection: Projection;
  axes: { research: Axis; security: Axis };
  presets: Preset[];
  lab: LabData;
  story: Story;
}

export interface ParentScore {
  parent: string;
  score: number;
  /** The record (project or section) that gave the parent its score. */
  bestId: string;
}
