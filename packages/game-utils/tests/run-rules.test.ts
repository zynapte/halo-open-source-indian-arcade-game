import { describe, expect, it } from 'vitest';
import {
  adaptiveEase,
  calculateRunXp,
  coinsForRun,
  availableModes,
  boardIdFor,
  curveAt,
  declineOffer,
  initialAttempts,
  livesFor,
  modeCoins,
  recordAttempt,
  scorePoints,
  shouldOfferRelaxed,
  starsFor,
  stepKind,
  unlockRelaxed,
} from '../src';

describe('lives modes', () => {
  it('maps the base lives per mode', () => {
    expect(livesFor('standard', 3)).toBe(3);
    expect(livesFor('hardcore', 3)).toBe(1);
    expect(livesFor('relaxed', 3)).toBe(5);
    expect(livesFor('relaxed', 6)).toBe(8);
  });
  it('never returns less than one life', () => {
    expect(livesFor('standard', 0)).toBe(1);
  });
  it('keeps the Standard board id, gives Hardcore its own and Relaxed none', () => {
    expect(boardIdFor('arrow-escape', 'standard')).toBe('arrow-escape');
    expect(boardIdFor('arrow-escape', 'hardcore')).toBe('arrow-escape.hardcore');
    expect(boardIdFor('arrow-escape', 'relaxed')).toBeNull();
  });
  it('scales coins by mode and rounds', () => {
    expect(modeCoins('standard', 7)).toBe(7);
    expect(modeCoins('hardcore', 7)).toBe(11);
    expect(modeCoins('relaxed', 7)).toBe(4);
    expect(modeCoins('relaxed', 0)).toBe(0);
  });
});

describe('Relaxed gate', () => {
  it('offers Relaxed only after 3 failures on the same level', () => {
    let s = initialAttempts();
    s = recordAttempt(s, 4, false);
    s = recordAttempt(s, 4, false);
    expect(shouldOfferRelaxed(s, 4)).toBe(false);
    s = recordAttempt(s, 4, false);
    expect(shouldOfferRelaxed(s, 4)).toBe(true);
    expect(shouldOfferRelaxed(s, 5)).toBe(false);
  });
  it('clears the count on a win and stops offering once unlocked', () => {
    let s = initialAttempts();
    for (let i = 0; i < 3; i++) s = recordAttempt(s, 2, false);
    s = recordAttempt(s, 2, true);
    expect(shouldOfferRelaxed(s, 2)).toBe(false);
    for (let i = 0; i < 3; i++) s = recordAttempt(s, 2, false);
    s = unlockRelaxed(s);
    expect(shouldOfferRelaxed(s, 2)).toBe(false);
    expect(availableModes(s)).toContain('relaxed');
    expect(availableModes(initialAttempts())).not.toContain('relaxed');
  });
});

describe('declining the offer', () => {
  it('snoozes it for several more failures and a win clears the snooze', () => {
    let s = initialAttempts();
    for (let i = 0; i < 3; i++) s = recordAttempt(s, 0, false);
    expect(shouldOfferRelaxed(s, 0)).toBe(true);
    s = declineOffer(s, 0);
    for (let i = 0; i < 8; i++) s = recordAttempt(s, 0, false);
    expect(shouldOfferRelaxed(s, 0)).toBe(false);
    s = recordAttempt(s, 0, false);
    expect(shouldOfferRelaxed(s, 0)).toBe(true);
    expect(shouldOfferRelaxed(recordAttempt(declineOffer(s, 0), 0, true), 0)).toBe(false);
  });
});

describe('adaptiveEase', () => {
  it('only eases Relaxed, from the second failure, down to 0.7', () => {
    expect(adaptiveEase('relaxed', 1)).toBe(1);
    expect(adaptiveEase('relaxed', 2)).toBeCloseTo(0.9);
    expect(adaptiveEase('relaxed', 3)).toBeCloseTo(0.8);
    expect(adaptiveEase('relaxed', 9)).toBeCloseTo(0.7);
    expect(adaptiveEase('standard', 9)).toBe(1);
    expect(adaptiveEase('hardcore', 9)).toBe(1);
  });
});

describe('curveAt', () => {
  const cfg = { base: 40, perStep: 4.5, max: 96 };
  it('matches the hand-written base + perStep formula, clamped', () => {
    expect(curveAt(cfg, 0)).toBe(40);
    expect(curveAt(cfg, 4)).toBe(58);
    expect(curveAt(cfg, 100)).toBe(96);
    expect(curveAt({ base: 760, perStep: -38, min: 340 }, 20)).toBe(340);
  });
  it('leaves waves off by default', () => {
    expect(stepKind(10)).toBe('normal');
    expect(curveAt(cfg, 10)).toBe(curveAt({ ...cfg, waves: {} }, 10));
  });
  it('scales only the ramp on breather and boss steps', () => {
    const waves = { breatherEvery: 5, breatherEase: 0.2, bossEvery: 10, bossBoost: 0.5 };
    const w = { base: 100, perStep: 10, waves };
    expect(stepKind(5, waves)).toBe('breather');
    expect(stepKind(10, waves)).toBe('boss');
    expect(curveAt(w, 5)).toBe(100 + 50 * 0.8);
    expect(curveAt(w, 10)).toBe(100 + 100 * 1.5);
    expect(curveAt(w, 7)).toBe(170);
  });
  it('applies the adaptive ease to the ramp', () => {
    expect(curveAt({ base: 100, perStep: 10 }, 10, 0.7)).toBeCloseTo(170);
  });
});

describe('scorePoints', () => {
  const cfg = {
    basePoints: 100,
    perLevelPoints: 25,
    speedMax: 100,
    speedPerSecond: 5,
    streakStep: 0.1,
    streakCap: 2,
    assistedShare: 0.5,
  };
  it('pays more for speed and streaks and half for hinted solves', () => {
    const base = { level: 2, streak: 0, puzzleMs: 0, assisted: false };
    expect(scorePoints(cfg, base)).toBe(250);
    expect(scorePoints(cfg, { ...base, puzzleMs: 10_000 })).toBe(200);
    expect(scorePoints(cfg, { ...base, streak: 5 })).toBe(375);
    expect(scorePoints(cfg, { ...base, assisted: true })).toBe(125);
  });
});

describe('starsFor', () => {
  const t = { two: 500, three: 900 };
  it('rates a clear by thresholds', () => {
    expect(starsFor(100, t, 'standard')).toBe(1);
    expect(starsFor(500, t, 'standard')).toBe(2);
    expect(starsFor(900, t, 'standard')).toBe(3);
  });
  it('caps stars for hints and Relaxed', () => {
    expect(starsFor(900, t, 'standard', true)).toBe(2);
    expect(starsFor(900, t, 'relaxed')).toBe(1);
  });
  it('supports lower-is-better measures', () => {
    const time = { two: 60, three: 30, lowerIsBetter: true };
    expect(starsFor(25, time, 'hardcore')).toBe(3);
    expect(starsFor(45, time, 'hardcore')).toBe(2);
    expect(starsFor(90, time, 'hardcore')).toBe(1);
  });
});

describe('mode rewards', () => {
  const run = (livesMode: 'relaxed' | 'standard' | 'hardcore') => ({
    gameId: 'arrow-escape',
    score: 2000,
    durationMs: 60_000,
    isPersonalBest: false,
    isDaily: false,
    livesMode,
  });
  const ctx = { boosted: false, earnedToday: 0 };

  it('pays Hardcore more coins than Standard and Relaxed less, even at the per-run cap', () => {
    const standard = coinsForRun(run('standard'), ctx).total;
    expect(coinsForRun(run('hardcore'), ctx).total).toBeGreaterThan(standard);
    expect(coinsForRun(run('relaxed'), ctx).total).toBeLessThan(standard);
  });
  it('keeps the daily cap the same for every mode', () => {
    const full = { boosted: false, earnedToday: 148 };
    expect(coinsForRun(run('hardcore'), full).total).toBe(2);
    expect(coinsForRun(run('standard'), full).total).toBe(2);
  });
  it('scales XP by mode', () => {
    const xp = (m: 'relaxed' | 'standard' | 'hardcore') => calculateRunXp(run(m)).totalXp;
    expect(xp('hardcore')).toBeGreaterThan(xp('standard'));
    expect(xp('relaxed')).toBeLessThan(xp('standard'));
  });
});
