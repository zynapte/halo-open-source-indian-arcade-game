import {
  OP_SYMBOL,
  restoreRunFields,
  saveRunFields,
  type Op,
  type RunState,
  type SavedRunFields,
} from '@halo/game-utils';
import { RUN } from '../config';
import { stateFor, type GameState } from './game';

export interface SavedRun {
  version: 1;
  run: SavedRunFields;
  fills: (Op | null)[];
}

export const serializeRun = (s: GameState): SavedRun => ({
  version: 1,
  run: saveRunFields(s.run),
  fills: s.fills,
});

/** Validate untrusted saved data; null when it cannot be trusted. The puzzle is rebuilt from the seed. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  if (!saved || saved.version !== 1) return null;
  const run: RunState | null = restoreRunFields(saved.run, RUN);
  if (!run) return null;
  const state = stateFor(run);
  const { fills } = saved;
  const valid = Array.isArray(fills) && fills.length === state.puzzle.solution.length;
  if (!valid || !fills.every((f) => f === null || f in OP_SYMBOL)) return null;
  const restored = { ...state, fills };
  const counts = fills.filter((f): f is Op => f !== null);
  const pool = state.puzzle.pool;
  if (pool && counts.some((op) => counts.filter((o) => o === op).length > (pool[op] ?? 0)))
    return null;
  return restored;
}
