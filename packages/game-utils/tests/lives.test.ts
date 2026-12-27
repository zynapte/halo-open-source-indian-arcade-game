import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  HOUR_MS,
  LIFE_REGEN_MS,
  TRIAL_MS,
  formatTrialLeft,
  getLivesConfig,
  hasUnlimitedLives,
  lifeCapForLevel,
  trialMsLeft,
  grantLives,
  initialLives,
  msToNextLife,
  spendLife,
  tickLives,
} from '../src/lives';
import { EMPTY_STREAK, liveStreak, streakAtRisk, touchStreak, weekDots } from '../src/streak';
import { EMPTY_AD_LEDGER, baseAdLives, drawAdReward } from '../src/ad-rewards';
import { applyRun, generateBoard } from '../src/daily-challenges';

const T0 = new Date(2026, 5, 10, 12, 0, 0).getTime();
const cfg = getLivesConfig(1);

describe('lives', () => {
  it('starts full and gets one life back every 30 minutes', () => {
    let s = initialLives(cfg);
    expect(s.lives).toBe(5);
    s = spendLife(s, cfg, T0);
    s = spendLife(s, cfg, T0);
    expect(s.lives).toBe(3);
    expect(tickLives(s, cfg, T0 + LIFE_REGEN_MS - 1).lives).toBe(3);
    expect(tickLives(s, cfg, T0 + LIFE_REGEN_MS).lives).toBe(4);
    expect(tickLives(s, cfg, T0 + 2 * LIFE_REGEN_MS).lives).toBe(5);
    expect(tickLives(s, cfg, T0 + 10 * HOUR_MS).lives).toBe(5);
  });

  it('keeps the partial wait when spending again mid-cycle', () => {
    let s = spendLife(initialLives(cfg), cfg, T0);
    s = spendLife(s, cfg, T0 + LIFE_REGEN_MS / 2);
    const later = tickLives(s, cfg, T0 + LIFE_REGEN_MS);
    expect(later.lives).toBe(4);
    expect(msToNextLife(later, cfg, T0 + LIFE_REGEN_MS)).toBe(LIFE_REGEN_MS);
  });

  it('does not refill an empty bank just because a new day began', () => {
    let s = initialLives(cfg);
    for (let i = 0; i < 5; i += 1) s = spendLife(s, cfg, T0);
    expect(spendLife(s, cfg, T0)).toBe(s);
    expect(tickLives(s, cfg, T0 + LIFE_REGEN_MS - 1).lives).toBe(0);
  });

  it('caps rewards at the hard cap', () => {
    const s = grantLives(initialLives(cfg), cfg, 100);
    expect(s.lives).toBe(cfg.hardCap);
  });
});

describe('lives cap by player level', () => {
  it('starts at 5, adds one every two levels and stops at 15', () => {
    expect(lifeCapForLevel(1)).toBe(5);
    expect(lifeCapForLevel(2)).toBe(5);
    expect(lifeCapForLevel(3)).toBe(6);
    expect(lifeCapForLevel(5)).toBe(7);
    expect(lifeCapForLevel(21)).toBe(15);
    expect(lifeCapForLevel(500)).toBe(15);
    expect(lifeCapForLevel(0)).toBe(5);
  });

  it('a higher level regenerates up to a bigger bank', () => {
    const big = getLivesConfig(9);
    expect(big.regenCap).toBe(9);
    expect(tickLives({ lives: 5, anchor: T0 }, big, T0 + 10 * HOUR_MS).lives).toBe(9);
    expect(initialLives(big).lives).toBe(9);
  });
});

describe('unlimited first week', () => {
  const first = T0;

  it('is on for seven days from the first open, then off', () => {
    expect(hasUnlimitedLives(first, first)).toBe(true);
    expect(hasUnlimitedLives(first, first + TRIAL_MS - 1)).toBe(true);
    expect(hasUnlimitedLives(first, first + TRIAL_MS)).toBe(false);
    expect(trialMsLeft(first, first + 2 * DAY_MS)).toBe(5 * DAY_MS);
  });

  it('is never on without a start time (0) or for an old install marked 1', () => {
    expect(hasUnlimitedLives(0, T0)).toBe(false);
    expect(hasUnlimitedLives(1, T0)).toBe(false);
  });

  it('formats the time left', () => {
    expect(formatTrialLeft(6 * DAY_MS + 4 * HOUR_MS)).toBe('6d 4h');
    expect(formatTrialLeft(5 * HOUR_MS + 20 * 60_000)).toBe('5h 20m');
    expect(formatTrialLeft(12 * 60_000)).toBe('12m');
  });
});

describe('streak', () => {
  it('extends on consecutive days and breaks on gaps', () => {
    let s = touchStreak(EMPTY_STREAK, T0);
    expect(s.count).toBe(1);
    expect(touchStreak(s, T0).count).toBe(1);
    s = touchStreak(s, T0 + 24 * HOUR_MS);
    expect(s.count).toBe(2);
    expect(streakAtRisk(s, T0 + 48 * HOUR_MS)).toBe(true);
    expect(liveStreak(s, T0 + 72 * HOUR_MS)).toBe(0);
    expect(touchStreak(s, T0 + 72 * HOUR_MS).count).toBe(1);
  });
});

describe('week dots', () => {
  it('lights one dot per streak day ending today, or yesterday when today is unplayed', () => {
    let s = touchStreak(EMPTY_STREAK, T0);
    expect(weekDots(s, T0)).toEqual([false, false, false, false, false, false, true]);
    s = touchStreak(s, T0 + 24 * HOUR_MS);
    s = touchStreak(s, T0 + 48 * HOUR_MS);
    expect(weekDots(s, T0 + 48 * HOUR_MS)).toEqual([false, false, false, false, true, true, true]);
    expect(weekDots(s, T0 + 72 * HOUR_MS)).toEqual([false, false, false, true, true, true, false]);
    expect(weekDots(s, T0 + 120 * HOUR_MS).every((d) => !d)).toBe(true);
  });
});

describe('ad rewards', () => {
  it('shrinks the base with the streak', () => {
    expect([0, 4, 5, 9, 10, 20].map(baseAdLives)).toEqual([6, 6, 5, 5, 4, 3]);
  });

  it('is deterministic, always lucky first, and never goes five plain ads in a row', () => {
    const first = drawAdReward(EMPTY_AD_LEDGER, 0);
    expect(first.grant.lucky).toBe(true);
    expect(drawAdReward(EMPTY_AD_LEDGER, 0)).toEqual(first);
    let ledger = EMPTY_AD_LEDGER;
    let plain = 0;
    for (let i = 0; i < 200; i += 1) {
      const d = drawAdReward(ledger, 6);
      expect(d.grant.lives).toBeGreaterThanOrEqual(4);
      plain = d.grant.lucky ? 0 : plain + 1;
      expect(plain).toBeLessThanOrEqual(4);
      ledger = d.ledger;
    }
  });
});

describe('daily challenges', () => {
  const games = ['tetris', '2048', 'letter-lock', 'hangman', 'kabaddi'];
  it('is stable for a day and tracks progress', () => {
    const a = generateBoard(games, T0);
    expect(generateBoard(games, T0 + 1000)).toEqual(a);
    expect(a.challenges).toHaveLength(3);
    const c = a.challenges[0]!;
    const run = { gameId: c.gameId, score: 1e9, durationMs: 1e9 };
    let board = a;
    for (let i = 0; i < 6; i += 1) board = applyRun(board, run).board;
    expect(board.challenges[0]!.progress).toBe(c.target);
  });

  it('picks the games played least, never-played first, and asks for a short try of a new game', () => {
    const plays = { tetris: 40, '2048': 25, 'letter-lock': 0, hangman: 3, kabaddi: 0 };
    const board = generateBoard(games, T0, plays);
    const ids = board.challenges.map((c) => c.gameId);
    expect(ids).toHaveLength(3);
    expect(ids).toEqual(expect.arrayContaining(['letter-lock', 'kabaddi', 'hangman']));
    expect(ids).not.toContain('tetris');
    const fresh = board.challenges.filter(
      (c) => c.gameId === 'letter-lock' || c.gameId === 'kabaddi',
    );
    expect(fresh.every((c) => c.kind === 'runs' && c.target === 2)).toBe(true);
    expect(generateBoard(games, T0, plays)).toEqual(board);
  });
});
