import type { GameSnapshot } from './game';

export type ColorId = number;

export interface TubeState {
  readonly id: number;
  readonly capacity: number;
  readonly segments: readonly ColorId[];
}

export interface PourMove {
  readonly from: number;
  readonly to: number;
  readonly color: ColorId;
  readonly count: number;
}

export interface LevelConfig {
  readonly id: number;
  readonly colors: number;
  readonly emptyTubes: number;
  readonly shuffleSteps: number;
}

/** What a suspended run stores. */
export interface SavedRun {
  snapshot?: GameSnapshot;
  timeLeftMs?: number;
  blitzUndos?: number;
}
