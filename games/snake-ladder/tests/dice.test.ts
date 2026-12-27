import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { faceOdds, rollDie } from '../src/logic/dice';
import { createGame, roll } from '../src/logic/game';

const sample = (power: number, n = 4000): number[] => {
  const counts = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i += 1) {
    const face = rollDie(createRng(`s${i}`), power);
    counts[face - 1] = (counts[face - 1] ?? 0) + 1;
  }
  return counts.map((c) => c / n);
};

describe('shake dice', () => {
  it('is a fair die with no shake and sums to 1 at any power', () => {
    expect(faceOdds(0).every((p) => Math.abs(p - 1 / 6) < 1e-9)).toBe(true);
    for (const p of [0.3, 0.7, 1]) expect(faceOdds(p).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
  });

  it('leans toward high numbers as power grows but still allows every face', () => {
    const none = sample(0);
    const full = sample(1);
    expect((full[5] ?? 0) - (none[5] ?? 0)).toBeGreaterThan(0.12);
    expect(full[0] ?? 0).toBeLessThan(none[0] ?? 1);
    expect(full.every((p) => p > 0.01)).toBe(true);
    const mean = (odds: number[]): number => odds.reduce((s, p, i) => s + p * (i + 1), 0);
    expect(mean(full)).toBeGreaterThan(mean(none) + 0.5);
  });

  it('is deterministic for the same seed and power', () => {
    expect(rollDie(createRng('x'), 0.8)).toBe(rollDie(createRng('x'), 0.8));
  });

  it('ignores shaking in the daily mode so ranked boards stay equal', () => {
    const rng = createRng('d');
    const daily = createGame('daily', 'seed', rng);
    expect(roll(daily, createRng('r'), 1).lastRoll).toBe(roll(daily, createRng('r'), 0).lastRoll);
  });
});
