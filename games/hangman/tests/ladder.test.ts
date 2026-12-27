import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { solverMisses } from '../src/logic/difficulty';
import { wordFor } from '../src/logic/game';

const seeds = Array.from({ length: 30 }, (_, i) => `h${i}`);

const misses = (level: number): number =>
  seeds.reduce((sum, s) => sum + solverMisses(wordFor('endless', createRng(s), level - 1)), 0) /
  seeds.length;

describe('endless words', () => {
  it('do not repeat within a run', () => {
    const words = Array.from({ length: 80 }, (_, r) => wordFor('endless', createRng('a'), r).word);
    expect(new Set(words).size).toBe(words.length);
  });

  it('get harder with the level', () => {
    const rates = [1, 4, 7].map(misses);
    expect(rates).toEqual([...rates].sort((a, b) => a - b));
    expect(rates[2]).toBeGreaterThanOrEqual(2);
  });
});
