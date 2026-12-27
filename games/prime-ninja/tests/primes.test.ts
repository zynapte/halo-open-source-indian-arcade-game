import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { formatCompositeFactor, generateNumber, getFactors, isPrime } from '../src/logic/primes';

describe('Prime Ninja - Primes Logic', () => {
  it('correctly identifies prime numbers', () => {
    const knownPrimes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 97];
    for (const p of knownPrimes) {
      expect(isPrime(p)).toBe(true);
    }
  });

  it('correctly identifies non-prime and composite numbers', () => {
    const nonPrimes = [
      -5, 0, 1, 4, 6, 8, 9, 10, 12, 14, 15, 16, 21, 25, 27, 33, 35, 49, 51, 77, 91,
    ];
    for (const c of nonPrimes) {
      expect(isPrime(c)).toBe(false);
    }
  });

  it('finds factors and formats explanations for composite numbers', () => {
    expect(getFactors(4)).toEqual({ a: 2, b: 2 });
    expect(getFactors(9)).toEqual({ a: 3, b: 3 });
    expect(getFactors(15)).toEqual({ a: 3, b: 5 });
    expect(getFactors(51)).toEqual({ a: 3, b: 17 });
    expect(getFactors(91)).toEqual({ a: 7, b: 13 });

    expect(formatCompositeFactor(9)).toBe('9 = 3 × 3');
    expect(formatCompositeFactor(51)).toBe('51 = 3 × 17');
    expect(formatCompositeFactor(91)).toBe('91 = 7 × 13');
  });

  it('generates valid numbers matching their isPrime status', () => {
    const rng = createRng('test-seed-primes');
    for (let level = 1; level <= 6; level += 1) {
      for (let i = 0; i < 20; i += 1) {
        const num = generateNumber(level, rng);
        expect(isPrime(num.value)).toBe(num.isPrime);
      }
    }
  });
});
