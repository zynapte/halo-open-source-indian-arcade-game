import type { GameState } from './logic/types';

export interface SavedRun {
  version: 1;
  state: Omit<GameState, 'previous'>;
  elapsedMs: number;
  timeLeftMs: number;
}

/** JSON-safe snapshot of a run (the one-step undo buffer is intentionally dropped). */
export function serializeRun(state: GameState, elapsedMs: number, timeLeftMs: number): SavedRun {
  const { size, tiles, score, moves, nextId, status, keepPlaying, undosLeft } = state;
  return {
    version: 1,
    state: { size, tiles, score, moves, nextId, status, keepPlaying, undosLeft },
    elapsedMs,
    timeLeftMs,
  };
}

const isTile = (value: unknown): boolean => {
  const tile = value as Record<string, unknown> | null;
  return !!tile && ['id', 'value', 'row', 'col'].every((key) => Number.isFinite(tile[key]));
};

/** Validate untrusted saved data; returns null when it cannot be trusted. */
export function restoreRun(
  saved: SavedRun | null | undefined,
): { state: GameState; elapsedMs: number; timeLeftMs: number } | null {
  if (!saved || saved.version !== 1 || !Array.isArray(saved.state?.tiles)) return null;
  if (!saved.state.tiles.every(isTile)) return null;
  return {
    state: { ...saved.state, previous: null } satisfies GameState,
    elapsedMs: saved.elapsedMs ?? 0,
    timeLeftMs: saved.timeLeftMs ?? 0,
  };
}
