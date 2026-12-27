import { CONFIG } from '../config';
import type { Attempt, GameState } from './game';

export interface SavedRun {
  version: 1;
  state: GameState;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const isAttempt = (a: Attempt): boolean =>
  finite(a.distance) && finite(a.lengths) && a.lengths >= 0 && typeof a.outcome === 'string';

function hasValidFields(s: GameState): boolean {
  const attemptsOk =
    Array.isArray(s.attempts) && s.attempts.length < CONFIG.attempts && s.attempts.every(isAttempt);
  return (
    typeof s.seed === 'string' &&
    attemptsOk &&
    finite(s.score) &&
    s.score >= 0 &&
    Array.isArray(s.fielders) &&
    finite(s.wind)
  );
}

/** Validate untrusted saved data; null when it cannot be trusted. Resumes at the start of the next turn. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || !hasValidFields(s)) return null;
  return {
    ...s,
    attempt: s.attempts.length,
    phase: 'tip',
    meterMs: 0,
    airT: 0,
    flight: null,
    flightT: 0,
  };
}
