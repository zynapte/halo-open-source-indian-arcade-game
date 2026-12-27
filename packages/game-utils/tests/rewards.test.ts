import { describe, expect, it } from 'vitest';
import {
  SEASON_CHALLENGES,
  WHEEL,
  applySeasonDaily,
  applySeasonRun,
  canClaimSeason,
  expectedCoins,
  freshSeason,
  pickSegment,
  seasonAt,
  seasonKey,
  seasonProgress,
  stopAngle,
} from '../src';

describe('spin wheel', () => {
  it('has eight segments with positive weights and each kind of reward', () => {
    expect(WHEEL).toHaveLength(8);
    expect(WHEEL.every((s) => s.weight > 0)).toBe(true);
    const kinds = new Set(WHEEL.map((s) => s.reward.kind));
    expect([...kinds].sort()).toEqual(['coins', 'item', 'life']);
  });

  it('picks segments in proportion to their weights', () => {
    const counts = new Array<number>(WHEEL.length).fill(0);
    const rolls = 10_000;
    for (let i = 0; i < rolls; i += 1) {
      const at = pickSegment((i + 0.5) / rolls);
      counts[at] = (counts[at] ?? 0) + 1;
    }
    const total = WHEEL.reduce((s, w) => s + w.weight, 0);
    WHEEL.forEach((s, i) => expect(counts[i]! / rolls).toBeCloseTo(s.weight / total, 2));
  });

  it('handles rolls at the edges', () => {
    expect(pickSegment(0)).toBe(0);
    expect(pickSegment(1)).toBe(WHEEL.length - 1);
    expect(pickSegment(-5)).toBe(0);
  });

  it('puts the chosen segment under the pointer', () => {
    expect(stopAngle(0)).toBe(337.5);
    for (let i = 0; i < WHEEL.length; i += 1) {
      const centre = (i + 0.5) * 45;
      expect((centre + stopAngle(i)) % 360).toBe(0);
    }
  });

  it('is worth roughly a few dozen coins a spin, so spins matter without flooding the economy', () => {
    const value = expectedCoins(60, 90);
    expect(value).toBeGreaterThan(30);
    expect(value).toBeLessThan(90);
  });
});

describe('season', () => {
  const now = new Date(2026, 10, 17, 12).getTime();

  it('is one season per calendar month and resets on a new month', () => {
    expect(seasonKey(now)).toBe('2026-11');
    const old = { ...freshSeason('2026-10'), progress: { runs: 9 } };
    expect(seasonAt(old, now)).toEqual(freshSeason('2026-11'));
    const current = { ...freshSeason('2026-11'), progress: { runs: 9 } };
    expect(seasonAt(current, now)).toBe(current);
    expect(seasonAt(null, now).key).toBe('2026-11');
  });

  it('counts runs, xp, personal bests and distinct games', () => {
    let s = freshSeason('2026-11');
    s = applySeasonRun(s, { gameId: 'tetris', xp: 120, isPersonalBest: true });
    s = applySeasonRun(s, { gameId: 'tetris', xp: 80, isPersonalBest: false });
    s = applySeasonRun(s, { gameId: 'snake', xp: 50, isPersonalBest: true });
    expect(s.progress).toMatchObject({ runs: 3, xp: 250, pb: 2, games: 2 });
    expect(s.games).toEqual(['tetris', 'snake']);
  });

  it('counts days the daily challenges were all finished', () => {
    const s = applySeasonDaily(applySeasonDaily(freshSeason('2026-11')));
    expect(s.progress['daily']).toBe(2);
  });

  it('a challenge can be claimed once when its target is reached', () => {
    const runs = SEASON_CHALLENGES.find((c) => c.id === 'runs')!;
    let s = freshSeason('2026-11');
    expect(canClaimSeason(s, runs)).toBe(false);
    s = { ...s, progress: { runs: runs.target + 5 } };
    expect(canClaimSeason(s, runs)).toBe(true);
    expect(seasonProgress(s, runs)).toBe(runs.target);
    expect(canClaimSeason({ ...s, claimed: ['runs'] }, runs)).toBe(false);
  });
});
