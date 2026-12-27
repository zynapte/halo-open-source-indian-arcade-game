import { restoreRunFields, saveRunFields, type SavedRunFields } from '@halo/game-utils';
import { RUN } from '../config';
import { stateFor, type GameState } from './game';

export interface SavedRun {
  version: 1;
  run: SavedRunFields;
  fills: (number | null)[];
}

export const serializeRun = (s: GameState): SavedRun => ({
  version: 1,
  run: saveRunFields(s.run),
  fills: s.fills,
});

const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Validate untrusted saved data; null when it cannot be trusted. The grid is rebuilt from the seed. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  if (!saved || saved.version !== 1) return null;
  const run = restoreRunFields(saved.run, RUN);
  if (!run) return null;
  const state = stateFor(run);
  const { fills } = saved;
  if (!Array.isArray(fills) || fills.length !== state.puzzle.solution.length) return null;
  const used = fills.filter((f): f is number => f !== null);
  const ok = fills.every((f) => f === null || (whole(f) && f < state.tiles.length));
  if (!ok || new Set(used).size !== used.length) return null;
  return { ...state, fills };
}
