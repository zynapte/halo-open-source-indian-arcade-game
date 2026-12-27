import type { AppServices, GameStorage } from '@halo/game-sdk';
import {
  calculateGameMastery,
  calculateLevelProgress,
  calculateRunXp,
  dayKey,
  getPlayerTier,
  type GameMasteryProgress,
  type LevelProgress,
  type PlayerTier,
  type RunInput,
  type XpBreakdown,
} from '@halo/game-utils';
import { appProfile } from './profile.svelte';
import { pushCentral } from './central';
import { appCoins } from './coins.svelte';
import { appLives } from './lives.svelte';

export interface GamificationState {
  totalXp: number;
  runsCount: number;
  gameStats: Record<string, { plays: number; bestScore: number }>;
  achievements: string[];
  /** Game id to the day its Daily bonus was last paid. */
  dailyPaid?: Record<string, string>;
}

export interface RunReward {
  xp: XpBreakdown;
  oldLevel: number;
  newLevel: number;
  didLevelUp: boolean;
  mastery: GameMasteryProgress;
  didMasteryLevelUp: boolean;
  newAchievements: string[];
}

const STORAGE_KEY = 'progress';

const DEFAULT_STATE: GamificationState = {
  totalXp: 0,
  runsCount: 0,
  gameStats: {},
  achievements: [],
};

let rawState = $state<GamificationState>({ ...DEFAULT_STATE });
let storageRef: GameStorage | null = null;

function evaluateAchievements(state: GamificationState, lastRun: RunInput): string[] {
  const next = new Set(state.achievements);
  const add = (id: string): void => void next.add(id);

  if (state.runsCount >= 1) add('first_run');
  if (state.runsCount >= 10) add('marathoner');
  if (lastRun.isPersonalBest) add('pb_hunter');
  if (lastRun.isDaily) add('daily_dash');

  const lvl = calculateLevelProgress(state.totalXp).level;
  if (lvl >= 5) add('rising_star');
  if (lvl >= 10) add('arcade_veteran');

  const gamesCount = Object.keys(state.gameStats).length;
  if (gamesCount >= 5) add('explorer');

  return Array.from(next);
}

export const appGamification = {
  get totalXp(): number {
    return rawState.totalXp;
  },
  get runsCount(): number {
    return rawState.runsCount;
  },
  get levelProgress(): LevelProgress {
    return calculateLevelProgress(rawState.totalXp);
  },
  get playerLevel(): number {
    return this.levelProgress.level;
  },
  get tier(): PlayerTier {
    return getPlayerTier(this.playerLevel);
  },
  get achievements(): string[] {
    return rawState.achievements;
  },
  /** Runs played in a game (0 = never). */
  playsOf(gameId: string): number {
    return rawState.gameStats[gameId]?.plays ?? 0;
  },
  getMastery(gameId: string): GameMasteryProgress {
    const stat = rawState.gameStats[gameId] ?? { plays: 0, bestScore: 0 };
    return calculateGameMastery(gameId, stat.plays, stat.bestScore);
  },
  async init(services: AppServices): Promise<void> {
    storageRef = services.storageFactory('__gamification__');
    await this.refresh();
    appProfile.subscribe(() => void this.refresh());
  },
  async refresh(): Promise<void> {
    if (!storageRef) return;
    try {
      const saved = await storageRef.get<GamificationState>(STORAGE_KEY);
      if (saved) {
        rawState = {
          totalXp: saved.totalXp ?? 0,
          runsCount: saved.runsCount ?? 0,
          gameStats: saved.gameStats ?? {},
          achievements: saved.achievements ?? [],
          dailyPaid: saved.dailyPaid ?? {},
        };
      } else {
        rawState = { ...DEFAULT_STATE, gameStats: {}, achievements: [] };
      }
    } catch {
      rawState = { ...DEFAULT_STATE, gameStats: {}, achievements: [] };
    }
    // The lives cap depends on the player level, so seed it from the saved XP at start-up / profile switch.
    appLives.syncLevel(this.playerLevel);
    void pushCentral(rawState.totalXp, rawState.runsCount);
  },
  /** The player chose the account's progress: its XP and runs replace this device's. */
  async adoptTotals(xp: number, runs: number): Promise<void> {
    rawState = { ...rawState, totalXp: xp, runsCount: runs };
    appLives.syncLevel(this.playerLevel);
    if (storageRef) await storageRef.set(STORAGE_KEY, rawState).catch(() => {});
  },
  async addXp(amount: number): Promise<void> {
    if (amount <= 0) return;
    rawState = { ...rawState, totalXp: rawState.totalXp + amount };
    appLives.syncLevel(this.playerLevel);
    void pushCentral(rawState.totalXp, rawState.runsCount);
    if (storageRef) await storageRef.set(STORAGE_KEY, rawState).catch(() => {});
  },
  /** True for the first Daily run of a game each day: only that one earns the Daily bonus. */
  claimDaily(gameId: string, now = Date.now()): boolean {
    const today = dayKey(now);
    if (rawState.dailyPaid?.[gameId] === today) return false;
    rawState = { ...rawState, dailyPaid: { ...rawState.dailyPaid, [gameId]: today } };
    return true;
  },
  async recordRun(run: RunInput): Promise<RunReward> {
    const oldLevel = this.playerLevel;
    const oldMastery = this.getMastery(run.gameId);
    const base = calculateRunXp(run);
    const boosted = appCoins.takeXpBoost();
    const xp = boosted ? { ...base, totalXp: base.totalXp * 2 } : base;

    const prevStat = rawState.gameStats[run.gameId] ?? { plays: 0, bestScore: 0 };
    const nextStat = {
      plays: prevStat.plays + 1,
      bestScore: Math.max(prevStat.bestScore, run.score),
    };

    const nextStats = { ...rawState.gameStats, [run.gameId]: nextStat };
    const nextRuns = rawState.runsCount + 1;
    const nextXp = rawState.totalXp + xp.totalXp;

    const draftState = { ...rawState, totalXp: nextXp, runsCount: nextRuns, gameStats: nextStats };
    const nextAchievements = evaluateAchievements(draftState, run);
    const newAchievements = nextAchievements.filter((a) => !rawState.achievements.includes(a));

    rawState = { ...draftState, achievements: nextAchievements };
    if (storageRef) {
      await storageRef.set(STORAGE_KEY, rawState).catch(() => {});
    }

    const newLevel = this.playerLevel;
    const newMastery = this.getMastery(run.gameId);
    appLives.syncLevel(newLevel);
    void pushCentral(rawState.totalXp, rawState.runsCount);

    return {
      xp,
      oldLevel,
      newLevel,
      didLevelUp: newLevel > oldLevel,
      mastery: newMastery,
      didMasteryLevelUp: newMastery.level > oldMastery.level,
      newAchievements,
    };
  },
};
