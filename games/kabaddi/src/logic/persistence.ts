import { CONFIG } from '../config';
import type { GameState } from './types';
import { progressOf, type Progress } from './match';

export interface SavedRun extends Progress {
  version: 2;
}

/** Saves between-raid progress only: a raid in progress restarts on resume, so it is always fair. */
export const serializeRun = (s: GameState): SavedRun => ({ version: 2, ...progressOf(s) });

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const tally = (t: unknown): boolean =>
  !!t &&
  typeof t === 'object' &&
  finite((t as Record<string, unknown>).you) &&
  finite((t as Record<string, unknown>).cpu);

const benchOk = (n: unknown): boolean => finite(n) && n >= 0 && n < CONFIG.squad;

const validProgress = (s: SavedRun): boolean =>
  Number.isInteger(s.raid) &&
  s.raid >= 0 &&
  s.raid < CONFIG.raids &&
  tally(s.points) &&
  tally(s.benched) &&
  benchOk(s.benched.you) &&
  benchOk(s.benched.cpu) &&
  Array.isArray(s.log) &&
  s.log.length === s.raid;

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): SavedRun | null {
  if (
    !saved ||
    saved.version !== 2 ||
    typeof saved.seed !== 'string' ||
    typeof saved.mode !== 'string'
  )
    return null;
  return validProgress(saved) ? saved : null;
}
