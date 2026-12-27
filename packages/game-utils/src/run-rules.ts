/**
 * Shared run rules for level-based games: lives modes, level curves, score points, stars and the Relaxed gate.
 * Pure functions only; games own storage, the clock and drawing. See docs/architecture/run-rules.md for the design.
 *
 * Not to be confused with `lives.ts`, the per-game bank of runs that regenerates over time. These are the lives
 * a player has *inside* one run.
 */

import type { LivesMode } from '@halo/game-sdk';

export type { LivesMode };

export const LIVES_MODES: readonly LivesMode[] = ['relaxed', 'standard', 'hardcore'];

export interface ModeRules {
  /** In-run lives for a game whose normal (Standard) count is `base`. */
  lives: (base: number) => number;
  /** Multiplies the coins a finished run pays. The score itself is never scaled. */
  coinMult: number;
  /** Multiplies the XP a finished run pays. */
  xpMult: number;
  /** Whether the run may be submitted to a leaderboard. */
  ranked: boolean;
  /** Board id suffix: Standard keeps the game's existing board, Hardcore gets its own. */
  boardSuffix: string | null;
  /** Most stars a level can earn. */
  maxStars: 1 | 2 | 3;
  /** Ad revives allowed per run. */
  adRevives: number;
  /** Whether the Daily challenge may be played in this mode. */
  daily: boolean;
  /** Whether a new personal best pays the bonus. */
  pbBonus: boolean;
  /** Whether difficulty eases after repeated failures on a level. */
  adaptive: boolean;
}

/** Relaxed gives this many more lives than the game's own: 5 for a 3-life game, 8 for hangman's 6. */
const RELAXED_EXTRA_LIVES = 2;

export const MODE_RULES: Readonly<Record<LivesMode, ModeRules>> = {
  relaxed: {
    lives: (base) => base + RELAXED_EXTRA_LIVES,
    coinMult: 0.5,
    xpMult: 0.5,
    ranked: false,
    boardSuffix: null,
    maxStars: 1,
    adRevives: 0,
    daily: false,
    pbBonus: false,
    adaptive: true,
  },
  standard: {
    lives: (base) => base,
    coinMult: 1,
    xpMult: 1,
    ranked: true,
    boardSuffix: '',
    maxStars: 3,
    adRevives: 1,
    daily: true,
    pbBonus: true,
    adaptive: false,
  },
  hardcore: {
    lives: () => 1,
    coinMult: 1.5,
    xpMult: 1.5,
    ranked: true,
    boardSuffix: '.hardcore',
    maxStars: 3,
    adRevives: 1,
    daily: true,
    pbBonus: true,
    adaptive: false,
  },
};

export const isLivesMode = (v: unknown): v is LivesMode =>
  typeof v === 'string' && (LIVES_MODES as readonly string[]).includes(v);

/** Lives a run starts with. `base` is the game's Standard count; always at least 1. */
export const livesFor = (mode: LivesMode, base: number): number =>
  Math.max(1, Math.round(MODE_RULES[mode].lives(base)));

/** Leaderboard id for a run, or null when this mode is not ranked. Standard keeps `baseId` unchanged. */
export function boardIdFor(baseId: string, mode: LivesMode): string | null {
  const rules = MODE_RULES[mode];
  return rules.ranked && rules.boardSuffix !== null ? baseId + rules.boardSuffix : null;
}

/** Coins a run pays after the mode multiplier (round half up, never below 0). */
export const modeCoins = (mode: LivesMode, coins: number): number =>
  Math.max(0, Math.round(coins * MODE_RULES[mode].coinMult));

// ---------------------------------------------------------------- Relaxed gate

/** Failed attempts on one level before Relaxed is offered. */
export const RELAXED_OFFER_FAILS = 3;

export interface AttemptState {
  /** Consecutive failed attempts, by level. A win clears the level. */
  fails: Readonly<Record<number, number>>;
  /** Once offered and accepted, Relaxed stays selectable for this game. */
  relaxedUnlocked: boolean;
}

export const initialAttempts = (): AttemptState => ({ fails: {}, relaxedUnlocked: false });

export function recordAttempt(state: AttemptState, level: number, won: boolean): AttemptState {
  if (won) {
    if (!(level in state.fails)) return state;
    const { [level]: _cleared, ...rest } = state.fails;
    return { ...state, fails: rest };
  }
  return { ...state, fails: { ...state.fails, [level]: (state.fails[level] ?? 0) + 1 } };
}

/** After "not now" the offer stays away for this many more failures on the level (and a win clears it). */
const SNOOZE_FAILS = RELAXED_OFFER_FAILS * 2;

/** The player declined the offer: do not ask again until they have failed this level a good deal more. */
export const declineOffer = (state: AttemptState, level: number): AttemptState => ({
  ...state,
  fails: { ...state.fails, [level]: -SNOOZE_FAILS },
});

/** True when the "Switch to Relaxed?" prompt should show. */
export const shouldOfferRelaxed = (state: AttemptState, level: number): boolean =>
  !state.relaxedUnlocked && (state.fails[level] ?? 0) >= RELAXED_OFFER_FAILS;

export const unlockRelaxed = (state: AttemptState): AttemptState =>
  state.relaxedUnlocked ? state : { ...state, relaxedUnlocked: true };

/** Modes the picker should show. Hardcore and Standard always; Relaxed once unlocked. */
export const availableModes = (state: AttemptState): LivesMode[] =>
  state.relaxedUnlocked ? ['relaxed', 'standard', 'hardcore'] : ['standard', 'hardcore'];

const EASE_PER_FAIL = 0.1;
const EASE_MAX = 0.3;
const EASE_AFTER_FAILS = 2;

/**
 * Difficulty ramp multiplier for repeated failures: 1 for modes that never adapt, otherwise 0.9 after two
 * failures on the level, down to 0.7. Apply it to the ramp part of a `curve`, never to Daily or ranked runs.
 */
export function adaptiveEase(mode: LivesMode, failsOnLevel: number): number {
  if (!MODE_RULES[mode].adaptive || failsOnLevel < EASE_AFTER_FAILS) return 1;
  const steps = failsOnLevel - EASE_AFTER_FAILS + 1;
  return 1 - Math.min(EASE_MAX, steps * EASE_PER_FAIL);
}

// ---------------------------------------------------------------- level curves

export interface CurveWaves {
  /** Every Nth step is a breather. 0 disables. */
  breatherEvery?: number;
  /** Fraction of the ramp removed on a breather. */
  breatherEase?: number;
  /** Every Nth step is a boss step. 0 disables. A step that is both counts as a boss. */
  bossEvery?: number;
  /** Fraction of the ramp added on a boss step. */
  bossBoost?: number;
}

export interface CurveConfig {
  base: number;
  /** Added per step. Negative for values that shrink as the game gets harder (spawn gaps). */
  perStep: number;
  min?: number;
  max?: number;
  /** Optional pacing waves. Off by default so migrated games keep their numbers. */
  waves?: CurveWaves;
}

/** What a step is in the pacing cycle. */
export type StepKind = 'normal' | 'breather' | 'boss';

export function stepKind(step: number, waves?: CurveWaves): StepKind {
  if (!waves || step < 1) return 'normal';
  if (waves.bossEvery && step % waves.bossEvery === 0) return 'boss';
  if (waves.breatherEvery && step % waves.breatherEvery === 0) return 'breather';
  return 'normal';
}

/**
 * `base + perStep * step`, clamped to [min, max]. `step` is whatever the game used before (level or level - 1),
 * so swapping a hand-written formula for this changes nothing. Waves scale only the ramp part, so they work for
 * values that grow and values that shrink alike. `ease` (see `adaptiveEase`) scales the ramp too.
 */
export function curveAt(cfg: CurveConfig, step: number, ease = 1): number {
  const kind = stepKind(step, cfg.waves);
  const wave =
    kind === 'boss'
      ? 1 + (cfg.waves?.bossBoost ?? 0)
      : kind === 'breather'
        ? 1 - (cfg.waves?.breatherEase ?? 0)
        : 1;
  const value = cfg.base + cfg.perStep * step * wave * ease;
  return Math.min(cfg.max ?? Infinity, Math.max(cfg.min ?? -Infinity, value));
}

// ---------------------------------------------------------------- scoring

export interface ScoreConfig {
  basePoints: number;
  perLevelPoints: number;
  /** Most speed bonus a solve can earn. */
  speedMax: number;
  /** Speed bonus lost per whole second spent. */
  speedPerSecond: number;
  /** Score multiplier gained per streak step. */
  streakStep: number;
  streakCap: number;
  /** A solve that used a hint scores this share. */
  assistedShare: number;
}

export interface ScoreInput {
  level: number;
  /** Solves in a row before this one. */
  streak: number;
  /** Time spent on this puzzle. */
  puzzleMs: number;
  assisted: boolean;
}

const MS_PER_SECOND = 1000;

/** Points for one solve: (base + level bonus + speed bonus) x streak multiplier, halved-ish when hinted. */
export function scorePoints(cfg: ScoreConfig, input: ScoreInput): number {
  const speed = Math.max(
    0,
    cfg.speedMax - Math.floor(input.puzzleMs / MS_PER_SECOND) * cfg.speedPerSecond,
  );
  const mult = Math.min(cfg.streakCap, 1 + cfg.streakStep * input.streak);
  const raw = (cfg.basePoints + cfg.perLevelPoints * input.level + speed) * mult;
  return Math.round(raw * (input.assisted ? cfg.assistedShare : 1));
}

// ---------------------------------------------------------------- stars

/** Score (or other measure) needed for 2 and 3 stars. 1 star is any clear. */
export interface StarThresholds {
  two: number;
  three: number;
  /** True when a smaller number is better (time, moves). Default false. */
  lowerIsBetter?: boolean;
}

/** Stars for a cleared level, capped by the mode and by hint use (a hinted clear tops out at 2). */
export function starsFor(
  value: number,
  thresholds: StarThresholds,
  mode: LivesMode,
  usedHint = false,
): 1 | 2 | 3 {
  const beats = (target: number): boolean =>
    thresholds.lowerIsBetter ? value <= target : value >= target;
  let stars: 1 | 2 | 3 = 1;
  if (beats(thresholds.three)) stars = 3;
  else if (beats(thresholds.two)) stars = 2;
  const cap = Math.min(MODE_RULES[mode].maxStars, usedHint ? 2 : 3);
  return Math.min(stars, cap) as 1 | 2 | 3;
}
