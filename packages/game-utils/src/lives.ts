/**
 * Lives engine: shared by every game. Pure functions only; the app owns persistence and the clock.
 *
 * Rules:
 * - A new player has unlimited lives for the first 7 days (`TRIAL_MS`).
 * - After that every game has its own bank: one life comes back every 30 minutes (`regenMs`).
 * - The most you can hold depends on your player level (`lifeCapForLevel`); rewards may overshoot up to `hardCap`.
 */

export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
/** One life comes back this often. */
export const LIFE_REGEN_MS = 30 * 60_000;
/** The unlimited-lives welcome period. */
export const TRIAL_MS = 7 * DAY_MS;

const BASE_CAP = 5;
const MAX_CAP = 15;
const LEVELS_PER_EXTRA_LIFE = 2;
const OVERSHOOT = 10;

export interface LivesConfig {
  /** Natural regeneration stops here. Grows with the player's level. */
  regenCap: number;
  /** Absolute ceiling, including ad, shop and challenge rewards. */
  hardCap: number;
  /** Lives a game starts with. */
  startLives: number;
  /** Time to earn one life. */
  regenMs: number;
  /** Lives one run costs. */
  runCost: number;
}

export interface LivesState {
  lives: number;
  /** Timestamp the current regeneration cycle started; null while full. */
  anchor: number | null;
}

/** Most lives a player can hold by regeneration: 5 at level 1, one more every two levels, 15 at most. */
export function lifeCapForLevel(playerLevel: number): number {
  const extra = Math.floor((Math.max(1, playerLevel) - 1) / LEVELS_PER_EXTRA_LIFE);
  return Math.min(MAX_CAP, BASE_CAP + extra);
}

export function getLivesConfig(playerLevel = 1): LivesConfig {
  const regenCap = lifeCapForLevel(playerLevel);
  return {
    regenCap,
    hardCap: regenCap + OVERSHOOT,
    startLives: regenCap,
    regenMs: LIFE_REGEN_MS,
    runCost: 1,
  };
}

/** Milliseconds of unlimited lives left for a player who first opened the app at `firstRunAt` (0 = over). */
export function trialMsLeft(firstRunAt: number, now: number): number {
  if (firstRunAt <= 0) return 0;
  return Math.max(0, firstRunAt + TRIAL_MS - now);
}

export const hasUnlimitedLives = (firstRunAt: number, now: number): boolean =>
  trialMsLeft(firstRunAt, now) > 0;

/** "6d 4h", "5h 20m" or "12m": how long the unlimited week has left. */
export function formatTrialLeft(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export function dayKey(now: number): string {
  const d = new Date(now);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function previousDayKey(now: number): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return dayKey(d.getTime());
}

export function msUntilTomorrow(now: number): number {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d.getTime() - now;
}

/** A brand-new game starts with a full bank. */
export function initialLives(config: LivesConfig): LivesState {
  return { lives: config.startLives, anchor: null };
}

function regenerate(state: LivesState, config: LivesConfig, now: number): LivesState {
  if (state.lives >= config.regenCap) return { ...state, anchor: null };
  // Clock moved backwards or no anchor yet: restart the cycle from now.
  const anchor = state.anchor === null || state.anchor > now ? now : state.anchor;
  const gained = Math.floor((now - anchor) / config.regenMs);
  if (gained <= 0) return { ...state, anchor };
  const lives = Math.min(config.regenCap, state.lives + gained);
  return {
    ...state,
    lives,
    anchor: lives >= config.regenCap ? null : anchor + gained * config.regenMs,
  };
}

/** Apply the lives regenerated since the last look. Safe to call as often as you like. */
export function tickLives(state: LivesState, config: LivesConfig, now: number): LivesState {
  const next = regenerate(state, config, now);
  return next.lives === state.lives && next.anchor === state.anchor ? state : next;
}

export function canSpend(state: LivesState, config: LivesConfig): boolean {
  return state.lives >= config.runCost;
}

/** Caller should tick first. Returns the same state if there is nothing to spend. */
export function spendLife(state: LivesState, config: LivesConfig, now: number): LivesState {
  if (!canSpend(state, config)) return state;
  const lives = state.lives - config.runCost;
  // Dropping below the cap starts a regeneration cycle.
  const anchor = lives < config.regenCap ? (state.anchor ?? now) : null;
  return { ...state, lives, anchor };
}

export function grantLives(state: LivesState, config: LivesConfig, amount: number): LivesState {
  if (amount <= 0) return state;
  const lives = Math.min(config.hardCap, state.lives + amount);
  return { ...state, lives, anchor: lives >= config.regenCap ? null : state.anchor };
}

/** Milliseconds until the next natural life, or null when full. */
export function msToNextLife(state: LivesState, config: LivesConfig, now: number): number | null {
  if (state.lives >= config.regenCap || state.anchor === null) return null;
  return Math.max(0, state.anchor + config.regenMs - now);
}

export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}
