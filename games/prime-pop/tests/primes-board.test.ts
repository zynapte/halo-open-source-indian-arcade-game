import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import {
  applyGravity,
  inDanger,
  initBoard,
  isOverflowing,
  pushRow,
  sumOf,
} from '../src/logic/board';
import {
  calculateScore,
  findNearestPrimes,
  getPrimeMultiplier,
  isPrime,
} from '../src/logic/primes';
import { rng, tilesFrom } from './helpers';

describe('primes', () => {
  it('identifies primes and rejects non-primes', () => {
    [2, 3, 5, 7, 11, 13, 97, 101, 7919].forEach((n) => expect(isPrime(n)).toBe(true));
    [-3, 0, 1, 4, 9, 15, 21, 25, 91, 7917, 2.5].forEach((n) => expect(isPrime(n)).toBe(false));
  });

  it('finds the nearest primes on both sides', () => {
    expect(findNearestPrimes(10)).toEqual({ lower: 7, higher: 11 });
    expect(findNearestPrimes(2)).toEqual({ lower: null, higher: 3 });
  });

  it('pays more per tile for bigger primes', () => {
    expect(getPrimeMultiplier(7)).toBe(1);
    expect(getPrimeMultiplier(13)).toBe(1.5);
    expect(getPrimeMultiplier(31)).toBe(2);
    expect(getPrimeMultiplier(43)).toBe(3);
    expect(getPrimeMultiplier(53)).toBe(5);
  });

  it('scores prime x tiles x multiplier with a 25% combo step', () => {
    expect(calculateScore(5, 2, 1)).toBe(10);
    expect(calculateScore(13, 3, 1)).toBe(Math.round(13 * 3 * 1.5));
    expect(calculateScore(5, 2, 3)).toBe(Math.round(10 * 1.5));
  });
});

describe('board', () => {
  it('starts with the configured number of full rows at the bottom', () => {
    const { tiles, nextId } = initBoard(rng());
    expect(tiles).toHaveLength(CONFIG.cols * CONFIG.initialRows);
    expect(Math.min(...tiles.map((t) => t.row))).toBe(CONFIG.rows - CONFIG.initialRows);
    expect(nextId).toBe(tiles.length + 1);
    expect(new Set(tiles.map((t) => t.id)).size).toBe(tiles.length);
  });

  it('is deterministic per seed', () => {
    expect(initBoard(rng('a')).tiles).toEqual(initBoard(rng('a')).tiles);
    expect(initBoard(rng('a')).tiles).not.toEqual(initBoard(rng('b')).tiles);
  });

  it('pushRow lifts every tile one row and adds a new bottom row without mutating', () => {
    const tiles = tilesFrom(['12345']);
    const before = JSON.stringify(tiles);
    const pushed = pushRow(tiles, 6, rng());
    expect(JSON.stringify(tiles)).toBe(before);
    expect(pushed.tiles.filter((t) => t.row === CONFIG.rows - 2)).toHaveLength(5);
    expect(pushed.tiles.filter((t) => t.row === CONFIG.rows - 1)).toHaveLength(5);
    expect(pushed.nextId).toBe(11);
  });

  it('detects overflow and danger', () => {
    const full = tilesFrom(Array<string>(CONFIG.rows).fill('11111'));
    expect(isOverflowing(full)).toBe(true);
    expect(isOverflowing(tilesFrom(['1']))).toBe(false);
    expect(inDanger(tilesFrom(Array<string>(CONFIG.rows - 1).fill('1....')))).toBe(true);
    expect(inDanger(tilesFrom(['11111']))).toBe(false);
  });

  it('gravity drops tiles into gaps per column', () => {
    const tiles = tilesFrom(['1', '.', '2']).filter((t) => t.value !== 2);
    const settled = applyGravity(tiles);
    expect(settled[0]?.row).toBe(CONFIG.rows - 1);
  });

  it('sums only the selected ids', () => {
    const tiles = tilesFrom(['123']);
    expect(sumOf(tiles, [1, 3])).toBe(4);
    expect(sumOf(tiles, [])).toBe(0);
  });
});
