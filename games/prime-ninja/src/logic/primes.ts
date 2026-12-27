import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';

/** Fast trial division for prime check. */
export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

/** Return the two smallest non-trivial integer factors a and b such that a * b = n. */
export function getFactors(n: number): { a: number; b: number } | null {
  if (isPrime(n) || n <= 3) return null;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) {
      return { a: i, b: Math.floor(n / i) };
    }
  }
  return null;
}

/** Human-readable explanation why a number is composite, e.g. "51 = 3 × 17". */
export function formatCompositeFactor(n: number): string {
  const factors = getFactors(n);
  if (!factors) return `${n} is not prime`;
  return `${n} = ${factors.a} × ${factors.b}`;
}

const POOLS = [
  // Lvl 1
  { p: [2, 3, 5, 7], c: [4, 6, 8, 9, 10] },
  // Lvl 2
  { p: [11, 13, 17, 19], c: [12, 14, 15, 16, 18, 20] },
  // Lvl 3
  { p: [23, 29], c: [21, 22, 24, 25, 26, 27, 28] },
  // Lvl 4-10
  { p: [31, 37, 41, 43, 47, 53], c: [33, 35, 39, 45, 49, 51, 55, 57] },
  // Lvl 11-25
  { p: [59, 61, 67, 71, 73, 79], c: [63, 65, 69, 75, 77, 81, 85, 87] },
  // Lvl 26-50
  { p: [83, 89, 97, 101, 103], c: [91, 93, 95, 111, 115, 117, 119] },
  // Lvl 51-75
  { p: [107, 109, 113, 127, 131], c: [121, 123, 133, 141, 143, 147] },
  // Lvl 76-100+
  { p: [137, 139, 149, 151, 157, 163], c: [153, 155, 161, 169, 171, 175] },
];

export interface GeneratedNumber {
  value: number;
  isPrime: boolean;
  isGolden: boolean;
}

function getPoolIndex(level: number): number {
  if (level <= 1) return 0;
  if (level === 2) return 1;
  if (level === 3) return 2;
  if (level <= 10) return 3;
  if (level <= 25) return 4;
  if (level <= 50) return 5;
  if (level <= 75) return 6;
  return 7;
}

export function generateNumber(
  level: number,
  rng: Rng,
  preferredType?: 'prime' | 'composite',
): GeneratedNumber {
  const wantPrime = preferredType ? preferredType === 'prime' : rng.chance(0.53);
  const pool = POOLS[getPoolIndex(level)]!;
  const list = wantPrime ? pool.p : pool.c;
  const value = list[rng.int(0, list.length - 1)] ?? (wantPrime ? 7 : 9);
  const isPrimeNum = isPrime(value);
  const isGolden = isPrimeNum && rng.chance(CONFIG.goldenPrimeChance);

  return { value, isPrime: isPrimeNum, isGolden };
}
