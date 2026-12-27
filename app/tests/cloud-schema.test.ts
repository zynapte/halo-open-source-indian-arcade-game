import { describe, expect, it } from 'vitest';
import {
  EMPTY_PENDING,
  balanceAfterSync,
  boardId,
  coinBalance,
  keepBest,
  linkGuestCoins,
  rankValue,
  scoreFromValue,
} from '../src/cloud/schema';

describe('boards', () => {
  it('names one board per game and mode', () => {
    expect(boardId('tetris', 'sprint')).toBe('tetris__sprint');
  });

  it('stores lower-is-better scores negated so bigger is always better', () => {
    expect(rankValue(120, 'higher')).toBe(120);
    expect(rankValue(120, 'lower')).toBe(-120);
    expect(rankValue(90, 'lower')).toBeGreaterThan(rankValue(120, 'lower'));
    expect(scoreFromValue(rankValue(95, 'lower'), 'lower')).toBe(95);
  });

  it('keeps only the best pending score per board', () => {
    let pending = keepBest({}, 'a__m', { score: 10, direction: 'higher' });
    pending = keepBest(pending, 'a__m', { score: 5, direction: 'higher' });
    expect(pending['a__m']?.score).toBe(10);
    pending = keepBest(pending, 'a__m', { score: 30, direction: 'higher' });
    expect(pending['a__m']?.score).toBe(30);
    let times = keepBest({}, 't__m', { score: 100, direction: 'lower' });
    times = keepBest(times, 't__m', { score: 80, direction: 'lower' });
    times = keepBest(times, 't__m', { score: 90, direction: 'lower' });
    expect(times['t__m']?.score).toBe(80);
  });
});

describe('coins', () => {
  it('the balance is earned minus spent and never negative', () => {
    expect(coinBalance({ earned: 500, spent: 120 })).toBe(380);
    expect(coinBalance({ earned: 10, spent: 50 })).toBe(0);
  });

  it('adds guest coins to an account once per account', () => {
    const guest = { lifetimeEarned: 300, balance: 180 };
    const first = linkGuestCoins(EMPTY_PENDING, 'u1', guest);
    expect(first).toEqual({ earn: 300, spend: 120, linkedUid: 'u1' });
    expect(linkGuestCoins(first, 'u1', guest)).toBe(first);
    const other = linkGuestCoins(first, 'u2', guest);
    expect(other.linkedUid).toBe('u2');
  });

  it('after a sync the balance is the account balance plus what changed meanwhile', () => {
    const pushed = { earn: 100, spend: 20 };
    const nowPending = { earn: 130, spend: 20, linkedUid: 'u1' };
    expect(balanceAfterSync({ earned: 1000, spent: 400 }, pushed, nowPending)).toBe(630);
    const spentMore = { earn: 100, spend: 50, linkedUid: 'u1' };
    expect(balanceAfterSync({ earned: 1000, spent: 400 }, pushed, spentMore)).toBe(570);
  });
});
