import { CONFIG } from '../config';
import type { Board } from './board';
import type { GameState } from './game';

export interface SavedRun {
  version: 1;
  state: GameState;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

const isSquare = (n: unknown): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= CONFIG.last;
const isLink = (l: { from: number; to: number }): boolean =>
  isSquare(l.from) && isSquare(l.to) && l.from > 0 && l.to > 0;
const isBoard = (b: Board | undefined): boolean =>
  !!b &&
  Array.isArray(b.ladders) &&
  Array.isArray(b.snakes) &&
  [...b.ladders, ...b.snakes].every(isLink);

const validRerolls = (r: unknown): boolean =>
  Array.isArray(r) && r.every((n) => Number.isInteger(n) && n >= 0 && n <= CONFIG.rerolls);

function hasValidSeats(s: GameState): boolean {
  const n = Array.isArray(s.kinds) ? s.kinds.length : 0;
  const arrays = [s.pos, s.rerolls, s.turns];
  return (
    n >= 2 &&
    n <= 4 &&
    s.kinds.every((k) => k === 'human' || k === 'cpu') &&
    arrays.every((a) => Array.isArray(a) && a.length === n) &&
    Number.isInteger(s.turn) &&
    s.turn >= 0 &&
    s.turn < n
  );
}

function hasValidFields(s: GameState): boolean {
  return (
    typeof s.seed === 'string' &&
    isBoard(s.board) &&
    hasValidSeats(s) &&
    s.pos.every(isSquare) &&
    validRerolls(s.rerolls)
  );
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || s.winner !== null || !hasValidFields(s)) return null;
  return { ...s, phase: s.kinds[s.turn] === 'cpu' ? 'cpu' : 'idle' };
}
