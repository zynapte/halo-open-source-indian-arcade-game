import { LIVES_MODES, livesFor } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Card, GameState } from './game';

export interface SavedRun {
  version: 1;
  state: GameState;
}

const FACES = ['down', 'up', 'matched'];
const int = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

function cardsOk(s: GameState): boolean {
  if (!Array.isArray(s.cards) || s.cards.length === 0 || s.cards.length % 2 !== 0) return false;
  const counts = new Map<number, number>();
  for (const c of s.cards as Card[]) {
    if (!c || !int(c.symbol) || c.symbol >= CONFIG.symbols || !FACES.includes(c.face)) return false;
    counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1);
  }
  return [...counts.values()].every((n) => n === 2);
}

function openOk(s: GameState): boolean {
  return (
    Array.isArray(s.open) && s.open.length <= 1 && s.open.every((i) => int(i) && i < s.cards.length)
  );
}

const countsOk = (s: GameState): boolean =>
  [s.level, s.moves, s.misses, s.streak, s.score].every(int) && s.level >= 1;

const boardOk = (s: GameState): boolean =>
  s.phase === 'playing' && !s.pending && cardsOk(s) && openOk(s);

/**
 * Validate untrusted saved data; null when it cannot be trusted. Only a settled, mid-level board
 * is accepted: a half-resolved mismatch or a finished run is not resumable.
 */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || typeof s.seed !== 'string') return null;
  // Runs saved before lives modes had no allowance of their own: they used the game's.
  const extraMisses = s.extraMisses ?? CONFIG.extraMisses;
  const allowed = LIVES_MODES.map((m) => livesFor(m, CONFIG.extraMisses));
  if (!allowed.includes(extraMisses)) return null;
  return countsOk(s) && boardOk(s) ? { ...s, extraMisses } : null;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});
