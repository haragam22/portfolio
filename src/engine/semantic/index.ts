// Semantic engine: pure TypeScript vector maths over public/data. Must not import React or Three
// (enforced by ESLint no-restricted-imports and tests/unit/engineBoundary.test.ts).
export type {
  Axis,
  LabData,
  LabFixture,
  ParentScore,
  Preset,
  Projection,
  RecordMeta,
  SpaceData,
  Story,
  StoryLeg,
} from './types';
export { dot, norm, normalize, clampUnit } from './vector';
export { scoreRecords, rankParents, topRecords } from './rank';
export { steer } from './steer';
export { projectPoint, projectDirection, type Vec3 } from './project';
export { parseSpace, ArtifactError, SCHEMA_VERSION, type RawSpace } from './validate';
export {
  afterFirstPaint,
  loadSpace,
  sha256Hex,
  FALLBACK_ROUTE,
  MAX_FILE_BYTES,
  type LoadResult,
} from './load';
