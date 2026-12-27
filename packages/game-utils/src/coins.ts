import { DEFAULT_THRESHOLDS, GAME_THRESHOLDS } from './gamification-data';
import { dayKey, previousDayKey } from './lives';
import { MODE_RULES } from './run-rules';
import type { LivesMode } from '@halo/game-sdk';
import type { StreakState } from './streak';

/**
 * The central coin economy, shared by every game. Pure rules only: the app owns persistence and the clock.
 * Coins are earned by finishing runs (and by levelling up and claiming challenges) and spent in the shop on
 * lives, boosts and streak protection.
 */

export interface CoinRun {
  gameId: string;
  score: number;
  durationMs: number;
  isPersonalBest: boolean;
  isDaily: boolean;
  /** Lives mode of the run (default standard): scales both the coins and the per-run cap. */
  livesMode?: LivesMode;
}

export interface CoinBreakdown {
  base: number;
  tier: number;
  time: number;
  pbBonus: number;
  dailyBonus: number;
  boostBonus: number;
  /** What was actually paid after the per-run and daily limits. */
  total: number;
}

export const COIN_RULES = {
  /** A run shorter than this only pays a token coin, so quitting and restarting earns nothing. */
  minRunMs: 10_000,
  baseCoins: 3,
  tokenCoins: 1,
  perTier: 1,
  msPerTimeCoin: 30_000,
  maxTimeCoins: 6,
  pbBonus: 5,
  dailyBonus: 6,
  boostShare: 0.5,
  /** A fifth of what a life costs in the shop (30): grinding coins is slow, so watching an ad is the quicker way to lives. */
  maxPerRun: 6,
  /** While an unlimited-lives pack runs, runs pay this share of coins (otherwise the pack could pay for itself). */
  packShare: 0.5,
  maxPerDay: 150,
  playerLevelUp: 15,
  masteryLevelUp: 25,
  challengeClaim: 10,
  challengeBonus: 25,
} as const;

/** How many score thresholds of the game the score has reached (0 to 4): the run's skill tier. */
export function scoreTier(gameId: string, score: number): number {
  const thresholds = GAME_THRESHOLDS[gameId] ?? DEFAULT_THRESHOLDS;
  return thresholds.filter((value, index) => index > 0 && score >= value).length;
}

export interface EarnContext {
  /** A coin boost is active for this run. */
  boosted: boolean;
  /** Coins from runs already paid today. */
  earnedToday: number;
  /** An unlimited-lives pack is running: coins are halved. */
  packActive?: boolean;
}

function runParts(run: CoinRun): Omit<CoinBreakdown, 'boostBonus' | 'total'> {
  const real = run.durationMs >= COIN_RULES.minRunMs;
  if (!real) return { base: COIN_RULES.tokenCoins, tier: 0, time: 0, pbBonus: 0, dailyBonus: 0 };
  return {
    base: COIN_RULES.baseCoins,
    tier: scoreTier(run.gameId, run.score) * COIN_RULES.perTier,
    time: Math.min(COIN_RULES.maxTimeCoins, Math.floor(run.durationMs / COIN_RULES.msPerTimeCoin)),
    pbBonus: run.isPersonalBest ? COIN_RULES.pbBonus : 0,
    dailyBonus: run.isDaily ? COIN_RULES.dailyBonus : 0,
  };
}

export function coinsForRun(run: CoinRun, ctx: EarnContext): CoinBreakdown {
  const { base, tier, time, pbBonus, dailyBonus } = runParts(run);
  // The mode scales the cap as well as the coins, otherwise Hardcore's bonus would vanish under the per-run cap.
  const modeMult = MODE_RULES[run.livesMode ?? 'standard'].coinMult;
  const subtotal = Math.round((base + tier + time + pbBonus + dailyBonus) * modeMult);
  const boostBonus = ctx.boosted ? Math.round(subtotal * COIN_RULES.boostShare) : 0;
  const room = Math.max(0, COIN_RULES.maxPerDay - ctx.earnedToday);
  const runCap = Math.round(COIN_RULES.maxPerRun * modeMult);
  const capped = Math.min(runCap, subtotal + boostBonus, room);
  const total = ctx.packActive ? Math.floor(capped * COIN_RULES.packShare) : capped;
  return { base, tier, time, pbBonus, dailyBonus, boostBonus, total };
}

// ---------------------------------------------------------------- shop

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Unlimited-lives packs: playing costs no lives (and shows no ads) for this long. */
export const PACKS = [
  { id: 'pack-30m', ms: 30 * MINUTE_MS, cost: 40 },
  { id: 'pack-1h', ms: HOUR_MS, cost: 70 },
  { id: 'pack-3h', ms: 3 * HOUR_MS, cost: 180 },
  { id: 'pack-6h', ms: 6 * HOUR_MS, cost: 300 },
  { id: 'pack-1d', ms: DAY_MS, cost: 600 },
  { id: 'pack-1w', ms: 7 * DAY_MS, cost: 2500 },
  { id: 'pack-1m', ms: 30 * DAY_MS, cost: 8000 },
] as const;

export type PackId = (typeof PACKS)[number]['id'];

export type ShopItemId = 'life' | 'refill' | 'xp-boost' | 'coin-boost' | 'streak-freeze' | PackId;

export interface ShopItem {
  id: ShopItemId;
  cost: number;
  /** The player picks which game the item applies to (no item needs it now: lives are shared by every game). */
  needsGame: boolean;
  /** Most the player can hold at once (for stockable items). */
  maxOwned?: number;
  /** For an unlimited-lives pack: how long it lasts. */
  packMs?: number;
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  { id: 'life', cost: 30, needsGame: false },
  { id: 'refill', cost: 90, needsGame: false },
  { id: 'xp-boost', cost: 60, needsGame: false, maxOwned: 9 },
  { id: 'coin-boost', cost: 60, needsGame: false, maxOwned: 9 },
  { id: 'streak-freeze', cost: 120, needsGame: false, maxOwned: 2 },
  ...PACKS.map((p) => ({ id: p.id, cost: p.cost, needsGame: false, packMs: p.ms })),
];

export const isPack = (id: ShopItemId): id is PackId => id.startsWith('pack-');

/** Runs a boost lasts. */
export const BOOST_RUNS = 3;

export const shopItem = (id: ShopItemId): ShopItem | undefined =>
  SHOP_ITEMS.find((i) => i.id === id);

// ---------------------------------------------------------------- ledger

export interface CoinLedger {
  balance: number;
  lifetimeEarned: number;
  /** Day key and coins paid for runs on that day (the daily limit). */
  day: string;
  earnedToday: number;
}

export const EMPTY_COIN_LEDGER: CoinLedger = {
  balance: 0,
  lifetimeEarned: 0,
  day: '',
  earnedToday: 0,
};

/** Roll the "earned today" counter over at midnight. */
export function ledgerAt(ledger: CoinLedger, now: number): CoinLedger {
  return ledger.day === dayKey(now) ? ledger : { ...ledger, day: dayKey(now), earnedToday: 0 };
}

/** Add coins. `counted` coins (run rewards) also use up the daily limit. */
export function creditCoins(
  ledger: CoinLedger,
  amount: number,
  counted: boolean,
  now: number,
): CoinLedger {
  const base = ledgerAt(ledger, now);
  if (amount <= 0) return base;
  return {
    ...base,
    balance: base.balance + amount,
    lifetimeEarned: base.lifetimeEarned + amount,
    earnedToday: base.earnedToday + (counted ? amount : 0),
  };
}

/** Take coins; null when the balance is too low. */
export function debitCoins(ledger: CoinLedger, amount: number): CoinLedger | null {
  if (amount < 0 || ledger.balance < amount) return null;
  return { ...ledger, balance: ledger.balance - amount };
}

// ---------------------------------------------------------------- streak freeze

/**
 * A streak freeze covers exactly one missed day: if the last played day was two days ago and the player holds a
 * freeze, the streak carries on as if yesterday had been played.
 */
export function protectStreak(
  streak: StreakState,
  freezes: number,
  now: number,
): { streak: StreakState; used: boolean } {
  if (freezes <= 0 || streak.count <= 0 || streak.lastDay === '') return { streak, used: false };
  const d = new Date(now);
  d.setDate(d.getDate() - 2);
  const twoDaysAgo = dayKey(d.getTime());
  if (streak.lastDay !== twoDaysAgo) return { streak, used: false };
  return { streak: { ...streak, lastDay: previousDayKey(now) }, used: true };
}
