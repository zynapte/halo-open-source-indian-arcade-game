import { CONFIG } from '../config';
import { SIZE } from './board';
import type { GameState, Goal, Special } from './types';

export interface SavedRun {
  version: 2;
  state: GameState;
}

const SPECIALS: readonly Special[] = ['none', 'h', 'v', 'wrap', 'bomb'];

export const serializeRun = (state: GameState): SavedRun => ({
  version: 2,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

const count = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
/** The clock adds up fractional frame steps, so it is rarely a whole number. */
const duration = (v: unknown): v is number => Number.isFinite(v) && (v as number) >= 0;

function boardValid(board: GameState['board'], kinds: number): boolean {
  return (
    Array.isArray(board) &&
    board.length === SIZE &&
    board.every(
      (c) =>
        c !== null &&
        typeof c === 'object' &&
        SPECIALS.includes(c.special) &&
        Number.isInteger(c.kind) &&
        c.kind < kinds &&
        (c.special === 'bomb' ? c.kind === -1 : c.kind >= 0),
    )
  );
}

function goalValid(g: Goal, kinds: number): boolean {
  if (!g || !count(g.target) || g.target === 0) return false;
  if (g.type === 'score') return true;
  if (!count(g.got)) return false;
  return g.type === 'jelly' || (count(g.kind) && g.kind < kinds);
}

function levelValid(s: GameState): boolean {
  const goals = Array.isArray(s.goals) && s.goals.every((g) => goalValid(g, s.kinds));
  const jelly =
    Array.isArray(s.jelly) &&
    s.jelly.length === SIZE &&
    s.jelly.every((j) => typeof j === 'boolean');
  return (
    goals && jelly && count(s.level) && count(s.levelScore) && (s.level === 0 || s.goals.length > 0)
  );
}

function fieldsValid(s: GameState): boolean {
  const counts = [s.score, s.fills, s.bestCascade, s.cleared].every(count);
  const limit = s.movesLeft === null || count(s.movesLeft);
  const clock = s.timeLeftMs === null || duration(s.timeLeftMs);
  const kinds = Number.isInteger(s.kinds) && s.kinds >= 3 && s.kinds <= CONFIG.kinds;
  return counts && limit && clock && kinds && !(s.movesLeft === null && s.timeLeftMs === null);
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 2 || !fieldsValid(s) || !boardValid(s.board, s.kinds)) return null;
  return levelValid(s) ? s : null;
}
