import { describe, expect, it } from 'vitest';
import {
  calculateGameMastery,
  calculateLevelProgress,
  calculateRunXp,
  getInRunLevel,
  getPlayerTier,
  GAME_THRESHOLDS,
  xpForLevel,
} from '../src/gamification';

describe('gamification xp and levels', () => {
  it('computes xp thresholds correctly', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(200);
    expect(xpForLevel(3)).toBe(500);
    expect(xpForLevel(4)).toBe(900);
  });

  it('determines player tier based on level', () => {
    expect(getPlayerTier(1).name).toBe('Novice');
    expect(getPlayerTier(5).name).toBe('Apprentice');
    expect(getPlayerTier(12).name).toBe('Challenger');
    expect(getPlayerTier(25).name).toBe('Expert');
    expect(getPlayerTier(35).name).toBe('Master');
    expect(getPlayerTier(45).name).toBe('Grandmaster');
    expect(getPlayerTier(55).name).toBe('Legend');
  });

  it('calculates level progress within levels', () => {
    const p1 = calculateLevelProgress(0);
    expect(p1.level).toBe(1);
    expect(p1.progress).toBe(0);

    const p2 = calculateLevelProgress(100);
    expect(p2.level).toBe(1);
    expect(p2.progress).toBe(0.5);

    const p3 = calculateLevelProgress(200);
    expect(p3.level).toBe(2);
    expect(p3.progress).toBe(0);

    const p4 = calculateLevelProgress(350);
    expect(p4.level).toBe(2);
    expect(p4.progress).toBe(0.5);
  });

  it('calculates run xp properly with bonuses', () => {
    const xp = calculateRunXp({
      gameId: 'tetris',
      score: 100,
      durationMs: 4000,
      isPersonalBest: true,
      isDaily: true,
    });
    expect(xp.baseXp).toBe(60); // 20 + 4 * 10
    expect(xp.timeXp).toBe(2); // 4000ms / 2000
    expect(xp.pbBonus).toBe(75);
    expect(xp.dailyBonus).toBe(100);
    expect(xp.totalXp).toBe(237);
  });

  it('calculates game mastery progression', () => {
    const m1 = calculateGameMastery('tetris', 0, 0);
    expect(m1.level).toBe(1);
    expect(m1.title).toBe('Novice');

    const m2 = calculateGameMastery('tetris', 3, 200);
    expect(m2.level).toBe(2);
    expect(m2.title).toBe('Bronze');

    const m3 = calculateGameMastery('tetris', 1, 2500);
    expect(m3.level).toBe(3);
    expect(m3.title).toBe('Silver');

    const m5 = calculateGameMastery('tetris', 30, 15000);
    expect(m5.level).toBe(5);
    expect(m5.title).toBe('Diamond');
  });

  it('lets play count unlock Bronze and Silver only', () => {
    expect(calculateGameMastery('tetris', 100, 0).title).toBe('Silver');
    expect(calculateGameMastery('tetris', 0, 5000).title).toBe('Gold');
  });

  it('has thresholds that rise for every game', () => {
    for (const [id, t] of Object.entries(GAME_THRESHOLDS)) {
      expect(
        [...t].sort((a, b) => a - b),
        id,
      ).toEqual(t);
    }
  });

  it('calculates in-run level accurately based on score', () => {
    const l1 = getInRunLevel('tetris', 0);
    expect(l1.level).toBe(1);
    expect(l1.title).toBe('Novice');
    expect(l1.progress).toBe(0);

    const l2 = getInRunLevel('tetris', 500);
    expect(l2.level).toBe(2);
    expect(l2.title).toBe('Bronze');

    const l3 = getInRunLevel('tetris', 2500);
    expect(l3.level).toBe(3);
    expect(l3.title).toBe('Silver');

    const l5 = getInRunLevel('tetris', 15000);
    expect(l5.level).toBe(5);
    expect(l5.title).toBe('Diamond');
    expect(l5.progress).toBe(1);
  });
});
