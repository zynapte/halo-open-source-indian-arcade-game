import { describe, expect, it } from 'vitest';
import { fromCentral, fromTop, rankOf, share } from '../src/leaderboard/rows';

describe('leaderboard rows', () => {
  it('turns either board into the same kind of line', () => {
    const central = fromCentral(
      [{ profileId: 'a', nickname: 'Ann', avatar: 'av-01', xp: 900, runs: 12 }],
      (n) => `${n} runs`,
    );
    expect(central[0]).toEqual({
      id: 'a',
      avatar: 'av-01',
      nickname: 'Ann',
      raw: 900,
      detail: '12 runs',
    });
    const top = fromTop([
      { profileId: 'b', nickname: 'Bo', avatar: 'av-02', score: 50, createdAt: 0 },
    ]);
    expect(top[0]).toMatchObject({ id: 'b', raw: 50, detail: '' });
  });

  it('sizes bars against the leader, hides them for lower-is-better boards', () => {
    expect(share(50, 100, true)).toBe(0.5);
    expect(share(100, 100, true)).toBe(1);
    expect(share(1, 1000, true)).toBe(0.04);
    expect(share(50, 100, false)).toBe(0);
    expect(share(5, 0, true)).toBe(0);
  });

  it('finds the viewer, or 0 when they are not listed', () => {
    const lines = fromTop([
      { profileId: 'a', nickname: 'A', avatar: 'x', score: 9, createdAt: 0 },
      { profileId: 'b', nickname: 'B', avatar: 'x', score: 5, createdAt: 0 },
    ]);
    expect(rankOf(lines, 'b')).toBe(2);
    expect(rankOf(lines, 'z')).toBe(0);
  });
});
