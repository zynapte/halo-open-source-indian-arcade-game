import type { LivesMode } from '@halo/game-sdk';
import { LIVES_MODES, livesFor, scorePoints } from './run-rules';

/**
 * The rules shared by the one-answer puzzle games (Sumfit, Crossmath, Opsmith): Classic, Blitz and Daily modes, strikes,
 * the Blitz clock, streak scoring, hints, and saving a run. A game adds its own puzzle and what "solved" means.
 */
export interface RunConfig {
  maxStrikes: number;
  blitzMs: number;
  blitzSolveMs: number;
  blitzWrongMs: number;
  dailyPuzzles: number;
  dailyWrongPenalty: number;
  hintsStart: number;
  hintsBlitz: number;
  /** A solve that used a hint scores this share. */
  assistedShare: number;
  basePoints: number;
  perLevelPoints: number;
  speedMax: number;
  speedPerSecond: number;
  streakStep: number;
  streakCap: number;
}

export type RunPhase = 'playing' | 'solved' | 'over';
export type OverReason = 'strikes' | 'time' | 'done';

export interface RunState {
  mode: string;
  seed: string;
  /** Puzzle number, from 1. */
  level: number;
  score: number;
  strikes: number;
  /** Mistakes a Classic run allows: the config's `maxStrikes` scaled by the lives mode. */
  strikeLimit: number;
  streak: number;
  bestStreak: number;
  solved: number;
  hints: number;
  assisted: boolean;
  puzzleMs: number;
  timeLeftMs: number | null;
  phase: RunPhase;
  overReason: OverReason | null;
}

export type RunEvent =
  | { type: 'solved'; points: number; streak: number }
  | { type: 'wrong' }
  | { type: 'over'; reason: OverReason };

export const RUN_MODES = ['classic', 'blitz', 'daily'];

/** Daily puzzles start a little harder so five of them make a proper set. */
export const difficultyOf = (mode: string, level: number): number =>
  mode === 'daily' ? level + 2 : level;

export function createRun(
  mode: string,
  seed: string,
  cfg: RunConfig,
  livesMode: LivesMode = 'standard',
): RunState {
  return {
    mode,
    seed,
    level: 1,
    score: 0,
    strikes: 0,
    strikeLimit: livesFor(livesMode, cfg.maxStrikes),
    streak: 0,
    bestStreak: 0,
    solved: 0,
    hints: mode === 'blitz' ? cfg.hintsBlitz : cfg.hintsStart,
    assisted: false,
    puzzleMs: 0,
    timeLeftMs: mode === 'blitz' ? cfg.blitzMs : null,
    phase: 'playing',
    overReason: null,
  };
}

const over = (run: RunState, reason: OverReason): RunState => ({
  ...run,
  phase: 'over',
  overReason: reason,
});

/** The puzzle was solved: points for it (faster and longer streaks pay more; a hinted solve pays half). */
export function solveRun(
  run: RunState,
  cfg: RunConfig,
): { run: RunState; points: number; streak: number } {
  const points = scorePoints(cfg, run);
  const streak = run.streak + 1;
  const next: RunState = {
    ...run,
    score: run.score + points,
    streak,
    bestStreak: Math.max(run.bestStreak, streak),
    solved: run.solved + 1,
    timeLeftMs: run.timeLeftMs === null ? null : run.timeLeftMs + cfg.blitzSolveMs,
    phase: 'solved',
  };
  return { run: next, points, streak };
}

/** A wrong answer: a strike in Classic, lost time in Blitz, lost points in Daily. */
export function wrongRun(
  run: RunState,
  cfg: RunConfig,
): { run: RunState; over: OverReason | null } {
  const strikes = run.mode === 'classic' ? run.strikes + 1 : run.strikes;
  const next: RunState = {
    ...run,
    strikes,
    streak: 0,
    score: run.mode === 'daily' ? Math.max(0, run.score - cfg.dailyWrongPenalty) : run.score,
    timeLeftMs: run.timeLeftMs === null ? null : run.timeLeftMs - cfg.blitzWrongMs,
  };
  if (strikes >= run.strikeLimit) return { run: over(next, 'strikes'), over: 'strikes' };
  if (next.timeLeftMs !== null && next.timeLeftMs <= 0)
    return { run: over(next, 'time'), over: 'time' };
  return { run: next, over: null };
}

/** Time passes: the puzzle clock, and in Blitz the countdown (the run ends at zero). */
export function tickRun(run: RunState, dtMs: number): RunState {
  if (run.phase !== 'playing') return run;
  const timeLeftMs = run.timeLeftMs === null ? null : Math.max(0, run.timeLeftMs - dtMs);
  const next = { ...run, puzzleMs: run.puzzleMs + dtMs, timeLeftMs };
  return timeLeftMs === 0 ? over(next, 'time') : next;
}

/** After a solve: the next puzzle, or the end of the Daily set. */
export function nextRun(run: RunState, cfg: RunConfig): RunState {
  if (run.phase !== 'solved') return run;
  if (run.mode === 'daily' && run.level >= cfg.dailyPuzzles) return over(run, 'done');
  return { ...run, level: run.level + 1, assisted: false, puzzleMs: 0, phase: 'playing' };
}

/** Use one hint charge (null when none is left). The solve that follows scores half. */
export function spendHint(run: RunState): RunState | null {
  if (run.phase !== 'playing' || run.hints <= 0) return null;
  return { ...run, hints: run.hints - 1, assisted: true };
}

/** The run fields that are saved (the puzzle itself is rebuilt from the seed and level). */
export type SavedRunFields = Omit<RunState, 'phase' | 'overReason'>;

export function saveRunFields(run: RunState): SavedRunFields {
  const { phase: _phase, overReason: _reason, ...fields } = run;
  return fields;
}

const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
/** Clocks add up fractional frame steps, so they are rarely whole numbers. */
const duration = (v: unknown): v is number => Number.isFinite(v) && (v as number) >= 0;

/** Saved runs from before lives modes have no limit: they were Standard runs. Anything a mode could not produce is rejected. */
function limitOf(s: Partial<SavedRunFields>, cfg: RunConfig): number | null {
  const limit = s.strikeLimit ?? cfg.maxStrikes;
  const allowed = LIVES_MODES.map((m) => livesFor(m, cfg.maxStrikes));
  return allowed.includes(limit) ? limit : null;
}

function fieldsOk(s: Partial<SavedRunFields>, cfg: RunConfig, limit: number): boolean {
  const counts = [s.level, s.score, s.strikes, s.streak, s.bestStreak, s.solved, s.hints];
  if (!counts.every(whole) || !duration(s.puzzleMs) || (s.level as number) < 1) return false;
  if ((s.strikes as number) >= limit || (s.hints as number) > cfg.hintsStart) return false;
  return s.mode === 'blitz' ? duration(s.timeLeftMs) : s.timeLeftMs === null;
}

/** Validate untrusted saved fields; null when they cannot be trusted. */
export function restoreRunFields(
  saved: Partial<SavedRunFields> | null | undefined,
  cfg: RunConfig,
): RunState | null {
  if (!saved || typeof saved.mode !== 'string' || !RUN_MODES.includes(saved.mode)) return null;
  if (typeof saved.seed !== 'string' || typeof saved.assisted !== 'boolean') return null;
  const limit = limitOf(saved, cfg);
  if (limit === null || !fieldsOk(saved, cfg, limit)) return null;
  return { ...(saved as SavedRunFields), strikeLimit: limit, phase: 'playing', overReason: null };
}
