import type { Rng } from '@halo/game-sdk';
import { packRun, unpackRun, type SavedRun } from '@halo/game-utils';
import { QuickMinState } from './logic/game-state';

const FIELDS = [
  'maxLives',
  'round',
  'cards',
  'score',
  'streak',
  'bestStreak',
  'lives',
  'timeLeftMs',
  'roundTimeLeftMs',
  'status',
  'selectedCardId',
  'lastPickResult',
  'revealTimerMs',
] as const;

export type QuickMinFields = Pick<QuickMinState, (typeof FIELDS)[number]>;

const fieldsOf = (state: QuickMinState): QuickMinFields =>
  Object.fromEntries(FIELDS.map((key) => [key, state[key]])) as QuickMinFields;

export function packQuickMin(
  run: Omit<SavedRun<QuickMinState>, 'state'>,
  state: QuickMinState,
): SavedRun<QuickMinFields> {
  return packRun({ ...run, state: fieldsOf(state) });
}

export function unpackQuickMin(
  saved: unknown,
  rngFor: (seed: string) => Rng,
): SavedRun<QuickMinFields> | null {
  return unpackRun(saved, (mode, seed) => fieldsOf(new QuickMinState(mode, rngFor(seed))));
}

export function resumeQuickMin(run: SavedRun<QuickMinFields>, rng: Rng): QuickMinState {
  const state = new QuickMinState(run.mode, rng, run.state.maxLives);
  return Object.assign(state, run.state);
}
