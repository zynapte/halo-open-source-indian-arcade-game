import { describe, expect, it } from 'vitest';
import { scoreClear, sprintScore, type ClearInput } from '../src/logic/scoring';

const base: ClearInput = {
  lines: 0,
  spin: 'none',
  perfect: false,
  backToBack: false,
  combo: 0,
  level: 1,
};
const score = (over: Partial<ClearInput>) => scoreClear({ ...base, ...over });

describe('scoreClear', () => {
  it.each([
    [1, 100],
    [2, 300],
    [3, 500],
    [4, 800],
  ])('%i lines at level 1 = %i', (lines, points) => {
    expect(score({ lines }).points).toBe(points);
  });

  it('multiplies by level', () => {
    expect(score({ lines: 2, level: 5 }).points).toBe(1500);
  });

  it('awards T-spin points even with no lines', () => {
    expect(score({ spin: 'full' }).points).toBe(400);
    expect(score({ spin: 'mini' }).points).toBe(100);
  });

  it('scores T-spin line clears', () => {
    expect(score({ spin: 'full', lines: 1 }).points).toBe(800);
    expect(score({ spin: 'full', lines: 2 }).points).toBe(1200);
    expect(score({ spin: 'full', lines: 3 }).points).toBe(1600);
  });

  it('applies back-to-back x1.5 only to difficult clears', () => {
    expect(score({ lines: 4, backToBack: true }).points).toBe(1200);
    expect(score({ lines: 1, backToBack: true }).points).toBe(100);
    expect(score({ lines: 2, spin: 'full', backToBack: true }).points).toBe(1800);
  });

  it('adds a combo bonus of 50 x combo x level', () => {
    expect(score({ lines: 1, combo: 3, level: 2 }).points).toBe(200 + 300);
    expect(score({ lines: 0, combo: 3 }).points).toBe(0);
  });

  it('adds the perfect clear bonus', () => {
    expect(score({ lines: 4, perfect: true }).points).toBe(800 + 2000);
  });

  it('labels clears', () => {
    expect(score({ lines: 4 }).label).toBe('QUAD');
    expect(score({ lines: 4, backToBack: true }).label).toBe('B2B QUAD');
    expect(score({ lines: 2, spin: 'full' }).label).toBe('T-SPIN DOUBLE');
    expect(score({ lines: 1, spin: 'mini' }).label).toBe('T-SPIN MINI SINGLE');
    expect(score({ lines: 1, perfect: true }).label).toBe('PERFECT CLEAR SINGLE');
  });

  it('marks difficult clears', () => {
    expect(score({ lines: 4 }).difficult).toBe(true);
    expect(score({ lines: 3 }).difficult).toBe(false);
    expect(score({ spin: 'full', lines: 0 }).difficult).toBe(false);
  });
});

describe('sprintScore', () => {
  it('ranks faster finishes higher', () => {
    expect(sprintScore(true, 60_000, 40)).toBeGreaterThan(sprintScore(true, 90_000, 40));
    expect(sprintScore(true, 60_000, 40)).toBe(94_000);
  });

  it('never drops below the floor and scores a loss by lines', () => {
    expect(sprintScore(true, 99_999_999, 40)).toBe(1_000);
    expect(sprintScore(false, 1000, 17)).toBe(1_700);
  });
});
