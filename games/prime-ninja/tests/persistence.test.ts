import { describe, expect, it } from 'vitest';
import { evaluateComeback } from '../src/logic/persistence';
import type { PlayerRecord } from '../src/logic/types';

describe('Prime Ninja - Comeback & Persistence', () => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const NOW = 1700000000000;

  it('recognizes 2-day streak followed by 2-3 day break as a comeback', () => {
    const record: PlayerRecord = {
      lastPlayedMs: NOW - 3 * DAY_MS, // 3 days ago
      streakDays: 2,
      highestLevel: 15,
      totalRuns: 5,
    };

    const result = evaluateComeback(record, NOW);
    expect(result.isComeback).toBe(true);
    expect(result.streakDays).toBe(3); // streak rewarded and preserved
  });

  it('does not grant comeback for a player with only 1 day streak', () => {
    const record: PlayerRecord = {
      lastPlayedMs: NOW - 3 * DAY_MS,
      streakDays: 1, // only 1 day
      highestLevel: 5,
      totalRuns: 1,
    };

    const result = evaluateComeback(record, NOW);
    expect(result.isComeback).toBe(false);
  });

  it('normal consecutive daily play increments streak without comeback flag', () => {
    const record: PlayerRecord = {
      lastPlayedMs: NOW - 1 * DAY_MS, // yesterday
      streakDays: 2,
      highestLevel: 20,
      totalRuns: 10,
    };

    const result = evaluateComeback(record, NOW);
    expect(result.isComeback).toBe(false);
    expect(result.streakDays).toBe(3);
  });
});
