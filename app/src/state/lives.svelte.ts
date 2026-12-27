import type { AppServices, GameStorage } from '@halo/game-sdk';
import {
  applyRun,
  dayKey,
  drawAdReward,
  getLivesConfig,
  trialMsLeft,
  grantLives,
  liveStreak,
  protectStreak,
  spendLife,
  streakAtRisk,
  touchStreak,
  weekDots,
  type AdGrant,
  type ChallengeBoard,
  type LivesConfig,
  type LivesState,
} from '@halo/game-utils';
import { BONUS, bonusLives, boardFor, canClaimBonus, claimChallenge } from './lives-board';
import { buildView, mergeBanks, packLeftMs, poolAt } from './lives-pool';
import { startTrial } from './lives-trial';
import { appCoins } from './coins.svelte';
import { appProfile } from './profile.svelte';
import { appSettings } from './settings.svelte';
import { fresh, POOL, STORAGE_KEY, type LivesView, type Persisted } from './lives-types';

let state = $state<Persisted>(fresh());
/** Ticks once a second so countdowns and regeneration stay live. */
let now = $state(Date.now());
let storageRef: GameStorage | null = null;
let clock: ReturnType<typeof setInterval> | null = null;

/** Time left of the unlimited-lives week, counted from the first time the app was opened. */
let freshInstall = false;
const trialLeft = (at: number): number => trialMsLeft(appSettings.current.first_run_at, at);

/** Lives are shared by every game: one pool, whatever game asks. */
function configFor(_gameId?: string): LivesConfig {
  return getLivesConfig(state.level);
}

function current(_gameId: string, at: number): LivesState {
  return poolAt(state.games, configFor(), at);
}

/** Time left of a bought unlimited-lives pack. */
const packLeft = (at: number): number => packLeftMs(state.unlimitedUntil, at);

function persist(): void {
  void storageRef?.set(STORAGE_KEY, $state.snapshot(state)).catch(() => {});
}

function put(_gameId: string, next: LivesState): void {
  state.games = { ...state.games, [POOL]: next };
}

/** Add lives to a game's bank (capped at its hard cap). */
function give(gameId: string, amount: number, at: number): void {
  put(gameId, grantLives(current(gameId, at), configFor(gameId), amount));
}

function ensureBoard(at: number): ChallengeBoard {
  state.board = boardFor(state.board, at);
  return state.board;
}

export const appLives = {
  /** Reactive read: touching `now` re-evaluates every second. */
  view(gameId: string): LivesView {
    const config = configFor(gameId);
    return buildView({ config, bank: current(gameId, now), now }, trialLeft(now), packLeft(now));
  },
  /** Milliseconds left of a bought pack (0 = none). */
  get packLeft(): number {
    return packLeft(now);
  },
  /** Start an unlimited-lives pack; packs bought while one runs add their time on. */
  activatePack(ms: number): void {
    const at = Date.now();
    state.unlimitedUntil = Math.max(state.unlimitedUntil, at) + ms;
    now = at;
    persist();
  },
  /** Milliseconds left of the unlimited-lives welcome week (0 once it is over). */
  get trialLeft(): number {
    return trialLeft(now);
  },
  get now(): number {
    return now;
  },
  get streak(): number {
    return liveStreak(state.streak, now);
  },
  /** True once a run was played today, so the streak already counts for today. */
  get streakCountedToday(): boolean {
    void now;
    return state.streak.lastDay === dayKey(now);
  },
  get streakDots(): boolean[] {
    return weekDots(state.streak, now);
  },
  /** True the first time the app opens each day. */
  get shouldShowStreak(): boolean {
    return state.streakSeenDay !== dayKey(Date.now());
  },
  markStreakSeen(): void {
    state.streakSeenDay = dayKey(Date.now());
    persist();
  },
  get streakAtRisk(): boolean {
    return streakAtRisk(state.streak, now);
  },
  get board(): ChallengeBoard | null {
    void now;
    return state.board && state.board.dayKey === dayKey(now) ? state.board : null;
  },
  get canClaimBonus(): boolean {
    return canClaimBonus(this.board);
  },

  /** True for the launch right after a brand-new install. */
  get newInstall(): boolean {
    return freshInstall;
  },

  async init(services: AppServices): Promise<void> {
    storageRef = services.storageFactory('__lives__');
    await this.refresh();
    freshInstall = await startTrial(Object.keys(state.games).length > 0);
    appProfile.subscribe(() => void this.refresh());
    if (!clock) {
      clock = setInterval(() => (now = Date.now()), 1000);
      document.addEventListener('visibilitychange', () => (now = Date.now()));
    }
  },

  async refresh(): Promise<void> {
    now = Date.now();
    let saved: Persisted | null = null;
    try {
      saved = (await storageRef?.get<Persisted>(STORAGE_KEY)) ?? null;
    } catch {
      saved = null;
    }
    state = saved ? { ...fresh(), ...saved } : fresh();
    state.games = mergeBanks(state.games, configFor(), now) ?? state.games;
    ensureBoard(now);
    this.applyFreeze();
  },

  /** A streak freeze covers one missed day: spend one and keep the streak going. */
  applyFreeze(): void {
    const out = protectStreak(state.streak, appCoins.freezes, Date.now());
    if (!out.used || !appCoins.useFreeze()) return;
    state.streak = out.streak;
    persist();
  },

  /** Lives bought with coins; `amount` 'fill' tops the game up to its natural cap. */
  grantPurchased(gameId: string, amount: number | 'fill'): void {
    const at = Date.now();
    const have = current(gameId, at);
    const gain = amount === 'fill' ? configFor(gameId).regenCap - have.lives : amount;
    if (gain <= 0) return;
    give(gameId, gain, at);
    now = at;
    persist();
  },

  /** The lives cap follows the player level: keep it in sync (called after every run and at start-up). */
  syncLevel(level: number): void {
    if (state.level === level) return;
    state.level = level;
    persist();
  },

  /** Try to pay for a run. Counts the day toward the streak only when the run is paid (free in the first week). */
  consume(gameId: string): boolean {
    const at = Date.now();
    const config = configFor(gameId);
    const ticked = current(gameId, at);
    const free = trialLeft(at) > 0 || packLeft(at) > 0;
    if (!free && ticked.lives < config.runCost) {
      put(gameId, ticked);
      persist();
      return false;
    }
    if (!free) put(gameId, spendLife(ticked, config, at));
    state.streak = touchStreak(state.streak, at);
    now = at;
    persist();
    return true;
  },

  /** Called once a rewarded ad finished playing. */
  grantAd(gameId: string): AdGrant {
    const at = Date.now();
    const { grant, ledger } = drawAdReward(state.ads, liveStreak(state.streak, at));
    state.ads = ledger;
    give(gameId, grant.lives, at);
    now = at;
    persist();
    return grant;
  },

  /** Feed a finished run into today's challenges. Returns the ids that just completed. */
  recordRun(run: { gameId: string; score: number; durationMs: number }): string[] {
    const board = ensureBoard(Date.now());
    const result = applyRun(board, run);
    state.board = result.board;
    persist();
    return result.completed;
  },

  claim(challengeId: string): { xp: number; gameId: string; lives: number } | null {
    const out = claimChallenge(this.board, challengeId);
    if (!out) return null;
    state.board = out.board;
    give(out.gameId, out.lives, Date.now());
    persist();
    return { xp: out.xp, gameId: out.gameId, lives: out.lives };
  },

  claimBonus(): { xp: number } | null {
    const board = this.board;
    if (!canClaimBonus(board)) return null;
    give(POOL, bonusLives(board), Date.now());
    state.board = { ...board, bonusClaimed: true };
    persist();
    return BONUS;
  },
};

export type { LivesView } from './lives-types';
