import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import { createEmptyGrid } from '../src/logic/board';
import { findWords, calculateWordScore } from '../src/logic/detector';

const B = CONFIG.rows - 1;

describe('Word Drop - Detector', () => {
  it('detects a horizontal word', () => {
    const grid = createEmptyGrid();
    // Spell CAT at row 9, cols 0..2
    grid[B]![0] = { id: '1', letter: 'C', points: 3 };
    grid[B]![1] = { id: '2', letter: 'A', points: 1 };
    grid[B]![2] = { id: '3', letter: 'T', points: 1 };

    const matches = findWords(grid);
    expect(matches.length).toBe(1);
    expect(matches[0]?.word).toBe('CAT');
    expect(matches[0]?.direction).toBe('horizontal');
    expect(matches[0]?.cells.length).toBe(3);
  });

  it('detects a vertical word', () => {
    const grid = createEmptyGrid();
    // Spell DOG at col 4, rows 7..9
    grid[B - 2]![4] = { id: '1', letter: 'D', points: 2 };
    grid[B - 1]![4] = { id: '2', letter: 'O', points: 1 };
    grid[B]![4] = { id: '3', letter: 'G', points: 2 };

    const matches = findWords(grid);
    expect(matches.length).toBe(1);
    expect(matches[0]?.word).toBe('DOG');
    expect(matches[0]?.direction).toBe('vertical');
  });

  it('calculates word scores with length bonus', () => {
    // 3 letters: (3+1+1) * 1 * 50 = 250
    expect(calculateWordScore('CAT', [3, 1, 1], 1)).toBe(250);
    // 4 letters: (2+1+1+3) * 2 * 50 = 700
    expect(calculateWordScore('DROP', [2, 1, 1, 3], 1)).toBe(700);
  });
});
