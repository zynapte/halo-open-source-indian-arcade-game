/**
 * Rewarded-ad payout ("lucky draw").
 *
 * Visible rules: a base payout that shrinks as the daily streak grows, plus a chance of a
 * lucky bonus. Hidden rules: the first ad is always lucky, and the odds climb with every
 * unlucky ad until a bonus is guaranteed. The draw is seeded from the ad counter, so
 * reloading or reopening the app cannot reroll it.
 */

export interface AdLedger {
  /** Total rewarded ads watched. */
  adCount: number;
  /** Ads watched since the last lucky bonus. */
  sinceLucky: number;
}

export interface AdGrant {
  lives: number;
  base: number;
  bonus: number;
  lucky: boolean;
}

export const EMPTY_AD_LEDGER: AdLedger = { adCount: 0, sinceLucky: 0 };

export const AD_BASE_LIVES = 6;
export const MAX_LUCKY_BONUS = 3;
/** Odds of a lucky bonus after N consecutive plain ads. The last entry is a guarantee. */
const LUCKY_ODDS = [0.2, 0.3, 0.45, 0.65, 1] as const;

/** 6 lives per ad, then 5 from a 5-day streak, 4 from 10, 3 from 20. */
export function baseAdLives(streak: number): number {
  if (streak >= 20) return 3;
  if (streak >= 10) return 4;
  if (streak >= 5) return 5;
  return AD_BASE_LIVES;
}

/** Best case shown in the UI: "win up to N". */
export function maxAdLives(streak: number): number {
  return baseAdLives(streak) + MAX_LUCKY_BONUS;
}

/** Deterministic [0,1) hash of two integers (xorshift-style). */
function unit(a: number, b: number): number {
  let h = (Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function drawAdReward(
  ledger: AdLedger,
  streak: number,
  salt = 0,
): { grant: AdGrant; ledger: AdLedger } {
  const base = baseAdLives(streak);
  const first = ledger.adCount === 0;
  const odds = LUCKY_ODDS[Math.min(ledger.sinceLucky, LUCKY_ODDS.length - 1)] ?? 1;
  const lucky = first || unit(ledger.adCount, salt) < odds;
  const bonus = lucky ? 1 + Math.floor(unit(ledger.adCount, salt + 7919) * MAX_LUCKY_BONUS) : 0;
  return {
    grant: { lives: base + bonus, base, bonus, lucky },
    ledger: { adCount: ledger.adCount + 1, sinceLucky: lucky ? 0 : ledger.sinceLucky + 1 },
  };
}
