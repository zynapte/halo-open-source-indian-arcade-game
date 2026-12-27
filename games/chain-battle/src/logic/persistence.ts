import { CONFIG } from '../config';
import type { GameState } from './game';

export interface SavedRun {
  version: 1;
  state: GameState;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

function validSeats(s: GameState): boolean {
  const n = Array.isArray(s.kinds) ? s.kinds.length : 0;
  const flags = [s.moved, s.eliminated];
  return (
    n >= 2 &&
    n <= CONFIG.playerColors.length &&
    s.kinds.every((k) => k === 'human' || k === 'ai') &&
    flags.every((f) => Array.isArray(f) && f.length === n) &&
    Number.isInteger(s.turn) &&
    s.turn >= 0 &&
    s.turn < n
  );
}

function validCells(s: GameState): boolean {
  const n = s.kinds.length;
  return (
    s.cols === CONFIG.cols &&
    s.rows === CONFIG.rows &&
    Array.isArray(s.cells) &&
    s.cells.length === s.cols * s.rows &&
    s.cells.every((c) => isCount(c.count) && c.count < 8 && c.owner >= -1 && c.owner < n)
  );
}

/** Validate untrusted saved data; null when it cannot be trusted or the game is already over. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || s.winner !== null || typeof s.seed !== 'string') return null;
  if (!validSeats(s) || !validCells(s) || !isCount(s.turns) || !s.stats) return null;
  return s;
}
