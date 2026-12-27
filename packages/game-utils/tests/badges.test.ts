import { describe, expect, it } from 'vitest';
import {
  MAX_BADGE_LEVEL,
  allLevelBadges,
  earnedLevelBadges,
  levelBadge,
  masteryBadge,
  masteryBadges,
} from '../src/badges';

describe('badges', () => {
  it('has a unique badge for every player level', () => {
    const all = allLevelBadges();
    expect(all).toHaveLength(MAX_BADGE_LEVEL);
    expect(new Set(all.map((b) => b.id)).size).toBe(MAX_BADGE_LEVEL);
    expect(all.every((b) => b.icon.length > 0 && !/\p{Extended_Pictographic}/u.test(b.icon))).toBe(
      true,
    );
  });

  it('marks every fifth level as a milestone and scales rarity', () => {
    expect(levelBadge(5).milestone).toBe(true);
    expect(levelBadge(6).milestone).toBe(false);
    expect(levelBadge(1).rarity).toBe('common');
    expect(levelBadge(45).rarity).toBe('legendary');
  });

  it('unlocks level badges up to the current level', () => {
    expect(earnedLevelBadges(3).map((b) => b.level)).toEqual([1, 2, 3]);
    expect(earnedLevelBadges(999)).toHaveLength(MAX_BADGE_LEVEL);
  });

  it('builds five mastery badges per game', () => {
    const list = masteryBadges('tetris', 'Tetris');
    expect(list.map((b) => b.level)).toEqual([1, 2, 3, 4, 5]);
    expect(masteryBadge('tetris', 'Tetris', 5).milestone).toBe(true);
    expect(masteryBadge('tetris', 'Tetris', 9).level).toBe(5);
  });
});
