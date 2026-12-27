import { CONFIG } from '../config';
import { calculateScore, isPrime } from './primes';
import type { Tile } from './types';

export interface Suggestion {
  ids: number[];
  sum: number;
  points: number;
}

/**
 * Highest scoring prime-sum group of up to `CONFIG.hintSearchSize` tiles.
 * Brute force over combinations: at most a few tens of thousands on a full board.
 */
export function bestSelection(tiles: readonly Tile[]): Suggestion | null {
  let best: Suggestion | null = null;
  const chosen: Tile[] = [];

  const visit = (start: number): void => {
    if (chosen.length > 0) {
      const sum = chosen.reduce((total, tile) => total + tile.value, 0);
      const points = calculateScore(sum, chosen.length, 1);
      if (isPrime(sum) && (!best || points > best.points)) {
        best = { ids: chosen.map((tile) => tile.id), sum, points };
      }
    }
    if (chosen.length === CONFIG.hintSearchSize) return;
    for (let i = start; i < tiles.length; i++) {
      chosen.push(tiles[i] as Tile);
      visit(i + 1);
      chosen.pop();
    }
  };

  visit(0);
  return best;
}
