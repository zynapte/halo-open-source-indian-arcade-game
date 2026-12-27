import { describe, expect, it } from 'vitest';
import {
  COIN_RULES,
  EMPTY_COIN_LEDGER,
  coinsForRun,
  creditCoins,
  debitCoins,
  ledgerAt,
  protectStreak,
  scoreTier,
  PACKS,
  SHOP_ITEMS,
} from '../src/coins';
import { dayKey } from '../src/lives';

const run = {
  gameId: 'tetris',
  score: 0,
  durationMs: 60_000,
  isPersonalBest: false,
  isDaily: false,
};
const free = { boosted: false, earnedToday: 0 };

describe('coinsForRun', () => {
  it('pays a base amount plus a little for time played', () => {
    const out = coinsForRun(run, free);
    expect(out.base).toBe(COIN_RULES.baseCoins);
    expect(out.time).toBe(2);
    expect(out.total).toBe(COIN_RULES.baseCoins + 2);
  });

  it('pays more for better scores (skill tier), personal bests and daily runs, before the per-run limit', () => {
    const plain = coinsForRun(run, free);
    expect(coinsForRun({ ...run, score: 2500 }, free).tier).toBeGreaterThan(plain.tier);
    expect(coinsForRun({ ...run, isPersonalBest: true }, free).pbBonus).toBe(COIN_RULES.pbBonus);
    expect(coinsForRun({ ...run, isDaily: true }, free).dailyBonus).toBe(COIN_RULES.dailyBonus);
  });

  it('a run under ten seconds only pays a token coin', () => {
    const out = coinsForRun({ ...run, durationMs: 4000, score: 99999, isPersonalBest: true }, free);
    expect(out.total).toBe(COIN_RULES.tokenCoins);
  });

  it('a boost adds half again, still inside the per-run limit', () => {
    const plain = coinsForRun({ ...run, durationMs: 15_000 }, free);
    const boosted = coinsForRun({ ...run, durationMs: 15_000 }, { boosted: true, earnedToday: 0 });
    expect(boosted.boostBonus).toBe(Math.round(plain.total * COIN_RULES.boostShare));
    expect(boosted.total).toBe(Math.min(COIN_RULES.maxPerRun, plain.total + boosted.boostBonus));
  });

  it('no run pays more than a fifth of a life, so lives always keep their value', () => {
    const life = SHOP_ITEMS.find((i) => i.id === 'life')!.cost;
    expect(COIN_RULES.maxPerRun * 5).toBeLessThanOrEqual(life);
  });

  it('an unlimited pack halves what runs pay', () => {
    const normal = coinsForRun({ ...run, durationMs: 60_000, score: 2500 }, free).total;
    const packed = coinsForRun(
      { ...run, durationMs: 60_000, score: 2500 },
      { ...free, packActive: true },
    ).total;
    expect(normal).toBeGreaterThan(1);
    expect(packed).toBe(Math.floor(normal * COIN_RULES.packShare));
  });

  it('is limited per run and per day', () => {
    const huge = { ...run, score: 1e9, durationMs: 1e9, isPersonalBest: true, isDaily: true };
    expect(coinsForRun(huge, { boosted: true, earnedToday: 0 }).total).toBe(COIN_RULES.maxPerRun);
    expect(coinsForRun(run, { boosted: false, earnedToday: COIN_RULES.maxPerDay - 3 }).total).toBe(
      3,
    );
    expect(coinsForRun(run, { boosted: false, earnedToday: COIN_RULES.maxPerDay }).total).toBe(0);
  });

  it('scoreTier counts the thresholds a score has reached', () => {
    expect(scoreTier('tetris', 0)).toBe(0);
    expect(scoreTier('tetris', 500)).toBe(1);
    expect(scoreTier('tetris', 99999)).toBe(4);
  });
});

describe('ledger', () => {
  const now = new Date(2026, 0, 10, 12).getTime();

  it('credits and debits, and refuses to overspend', () => {
    const rich = creditCoins(EMPTY_COIN_LEDGER, 100, true, now);
    expect(rich).toMatchObject({ balance: 100, lifetimeEarned: 100, earnedToday: 100 });
    expect(debitCoins(rich, 30)?.balance).toBe(70);
    expect(debitCoins(rich, 101)).toBeNull();
  });

  it('only run rewards use up the daily limit', () => {
    const l = creditCoins(EMPTY_COIN_LEDGER, 40, false, now);
    expect(l.balance).toBe(40);
    expect(l.earnedToday).toBe(0);
  });

  it('resets the daily counter on a new day', () => {
    const l = creditCoins(EMPTY_COIN_LEDGER, 50, true, now);
    const next = ledgerAt(l, now + 24 * 3_600_000);
    expect(next.earnedToday).toBe(0);
    expect(next.balance).toBe(50);
  });

  it('the shop sells the basics and seven unlimited-lives packs, all with positive prices', () => {
    expect(SHOP_ITEMS).toHaveLength(5 + PACKS.length);
    expect(PACKS).toHaveLength(7);
    expect(SHOP_ITEMS.every((i) => i.cost > 0 && !i.needsGame)).toBe(true);
    const costs = PACKS.map((p) => p.cost);
    expect([...costs].sort((a, b) => a - b)).toEqual(costs);
    expect(PACKS.map((p) => p.ms)).toEqual([...PACKS.map((p) => p.ms)].sort((a, b) => a - b));
  });
});

describe('protectStreak', () => {
  const now = new Date(2026, 0, 10, 12).getTime();
  const daysAgo = (n: number) => dayKey(new Date(2026, 0, 10 - n, 12).getTime());

  it('covers exactly one missed day and then consumes the freeze', () => {
    const streak = { count: 6, lastDay: daysAgo(2), best: 6 };
    const out = protectStreak(streak, 1, now);
    expect(out.used).toBe(true);
    expect(out.streak.count).toBe(6);
    expect(out.streak.lastDay).toBe(daysAgo(1));
  });

  it('does nothing without a freeze, with a longer gap, or when nothing was missed', () => {
    expect(protectStreak({ count: 6, lastDay: daysAgo(2), best: 6 }, 0, now).used).toBe(false);
    expect(protectStreak({ count: 6, lastDay: daysAgo(3), best: 6 }, 2, now).used).toBe(false);
    expect(protectStreak({ count: 6, lastDay: daysAgo(1), best: 6 }, 2, now).used).toBe(false);
    expect(protectStreak({ count: 0, lastDay: '', best: 0 }, 2, now).used).toBe(false);
  });
});
