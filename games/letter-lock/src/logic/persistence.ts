import { CONFIG } from '../config';
import type { GameState } from './game';
import { isAnswer } from './words';

export interface SavedRun {
  version: 1;
  state: GameState;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

const isWord = (w: unknown): w is string => typeof w === 'string' && /^[A-Z]{5}$/.test(w);
const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

function validBoard(s: GameState): boolean {
  return (
    isWord(s.answer) &&
    isAnswer(s.answer) &&
    Array.isArray(s.guesses) &&
    s.guesses.length < CONFIG.maxGuesses &&
    s.guesses.every(isWord) &&
    typeof s.current === 'string' &&
    /^[A-Z]{0,5}$/.test(s.current)
  );
}

/** Validate untrusted saved data; null when it cannot be trusted or the round is already over. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || s.status !== 'playing' || typeof s.seed !== 'string')
    return null;
  if (!validBoard(s) || ![s.round, s.score, s.streak, s.solved].every(isCount)) return null;
  return s;
}
