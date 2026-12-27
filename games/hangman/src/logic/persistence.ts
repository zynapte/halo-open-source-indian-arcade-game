import { LIVES_MODES, livesFor } from '@halo/game-utils';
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

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0;

const isWord = (word: unknown): boolean => typeof word === 'string' && /^[A-Z]+$/.test(word);

function hasValidFields(s: GameState): boolean {
  const counts = [s.round, s.wrong, s.hints, s.score, s.streak, s.solved].every(isCount);
  const letters = Array.isArray(s.guessed) && s.guessed.every((l) => /^[A-Z]$/.test(l));
  return (
    isWord(s.word) && letters && counts && s.wrong <= s.maxWrong && s.hints <= CONFIG.hintsPerRun
  );
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1) return null;
  // Saves from before lives modes have no limit: they were Standard runs.
  const limit = s.maxWrong ?? CONFIG.maxWrong;
  if (!LIVES_MODES.some((m) => livesFor(m, CONFIG.maxWrong) === limit)) return null;
  if (!hasValidFields({ ...s, maxWrong: limit })) return null;
  return { ...s, maxWrong: limit, status: 'playing', lastGain: 0 };
}
