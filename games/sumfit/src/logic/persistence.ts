import { LIVES_MODES, livesFor } from '@halo/game-utils';
import { CONFIG } from '../config';
import { blankCount, createGame, withPuzzle, type GameState } from './game';

/** Only the run's progress is saved; the puzzle itself is rebuilt from the seed and puzzle number. */
export interface SavedRun {
  version: 1;
  mode: string;
  seed: string;
  level: number;
  score: number;
  strikes: number;
  /** Absent in saves from before lives modes: those were Standard runs. */
  strikeLimit?: number;
  streak: number;
  bestStreak: number;
  solved: number;
  hints: number;
  assisted: boolean;
  puzzleMs: number;
  timeLeftMs: number | null;
  fills: (number | null)[];
}

const MODES = ['classic', 'blitz', 'daily'];
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
/** Clocks add up fractional frame steps, so they are rarely whole numbers. */
const duration = (v: unknown): v is number => Number.isFinite(v) && (v as number) >= 0;

export function serializeRun(s: GameState): SavedRun {
  const { mode, seed, level, score, strikes, strikeLimit, streak, bestStreak, solved, hints } = s;
  const { assisted, puzzleMs, timeLeftMs, fills } = s;
  return {
    version: 1,
    mode,
    seed,
    level,
    score,
    strikes,
    strikeLimit,
    streak,
    bestStreak,
    solved,
    hints,
    assisted,
    puzzleMs,
    timeLeftMs,
    fills,
  };
}

/** The strike limit a mode could have produced, or null for anything else. */
function limitOf(r: SavedRun): number | null {
  const limit = r.strikeLimit ?? CONFIG.maxStrikes;
  const allowed = LIVES_MODES.map((m) => livesFor(m, CONFIG.maxStrikes));
  return allowed.includes(limit) ? limit : null;
}

function numbersOk(r: SavedRun, limit: number): boolean {
  const counts = [r.level, r.score, r.strikes, r.streak, r.bestStreak, r.solved, r.hints];
  return counts.every(whole) && r.level >= 1 && r.strikes < limit && r.hints <= CONFIG.hintsStart;
}

function fillsOk(r: SavedRun, blanks: number, tiles: number): boolean {
  if (!Array.isArray(r.fills) || r.fills.length !== blanks) return false;
  const used = r.fills.filter((f): f is number => f !== null);
  return used.every((id) => whole(id) && id < tiles) && new Set(used).size === used.length;
}

/** The strike limit of a saved run whose basic fields can be trusted; null when anything is off. */
function trustedLimit(saved: SavedRun | null | undefined): number | null {
  if (!saved || saved.version !== 1 || !MODES.includes(saved.mode)) return null;
  if (typeof saved.seed !== 'string') return null;
  const limit = limitOf(saved);
  if (limit === null || !numbersOk(saved, limit) || !duration(saved.puzzleMs)) return null;
  if (saved.mode === 'blitz' ? !duration(saved.timeLeftMs) : saved.timeLeftMs !== null) return null;
  return limit;
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const limit = trustedLimit(saved);
  if (!saved || limit === null) return null;
  const base = createGame(saved.mode, saved.seed);
  const dealt = withPuzzle(base, saved.level);
  if (!fillsOk(saved, blankCount(dealt.puzzle), dealt.tiles.length)) return null;
  const {
    score,
    strikes,
    streak,
    bestStreak,
    solved,
    hints,
    assisted,
    puzzleMs,
    timeLeftMs,
    fills,
  } = saved;
  return {
    ...dealt,
    score,
    strikes,
    strikeLimit: limit,
    streak,
    bestStreak,
    solved,
    hints,
    assisted,
    puzzleMs,
    timeLeftMs,
    fills,
  };
}
