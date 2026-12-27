import { CONFIG } from '../config';
import type { Ball, GameState } from './game';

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

const isBall = (b: Ball): boolean =>
  isCount(b.page) && isCount(b.digit) && b.digit <= 9 && isCount(b.runs);

function hasValidFields(s: GameState): boolean {
  const counts = [s.target, s.balls, s.wickets, s.runs].every(isCount);
  const inRange =
    s.wickets <= CONFIG.wickets && s.balls <= CONFIG.oversPerInnings * CONFIG.ballsPerOver;
  return (
    counts &&
    inRange &&
    Array.isArray(s.history) &&
    s.history.length === s.balls &&
    s.history.every(isBall)
  );
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || typeof s.seed !== 'string' || !hasValidFields(s)) return null;
  return { ...s, status: 'playing' };
}
