import { describe, it, expect } from 'vitest';
import { createRng } from '../src/seeded-rng';
import golden from './rng-golden.json';

describe('createRng', () => {
  it.each(Object.entries(golden))(
    'matches the committed golden vector for seed "%s"',
    (seed, expected) => {
      const rng = createRng(seed);
      const actual = Array.from({ length: expected.length }, () => rng.next());
      actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index] ?? NaN, 12));
    },
  );

  it('returns floats in [0, 1)', () => {
    const rng = createRng('range');
    for (let i = 0; i < 1000; i++) {
      const value = rng.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('bounds int() within min and max inclusive', () => {
    const rng = createRng('test-bounds');
    for (let i = 0; i < 100; i++) {
      const val = rng.int(3, 7);
      expect(val).toBeGreaterThanOrEqual(3);
      expect(val).toBeLessThanOrEqual(7);
    }
  });

  it('shuffle returns a valid permutation', () => {
    const rng = createRng('test-shuffle');
    const original = [1, 2, 3, 4, 5, 6, 7];
    const shuffled = rng.shuffle(original);
    expect(shuffled).toHaveLength(original.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(original);
    expect(original).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('fork produces independent deterministic child streams', () => {
    const rng1 = createRng('parent');
    const child1 = rng1.fork('childA');
    const v1 = child1.next();

    const rng2 = createRng('parent');
    rng2.next(); // consume parent
    const child2 = rng2.fork('childA');
    const v2 = child2.next();

    expect(v1).toBe(v2);
  });
});
