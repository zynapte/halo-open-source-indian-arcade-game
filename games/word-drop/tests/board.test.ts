import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import { createEmptyGrid, getDropRow, applyGravity } from '../src/logic/board';

const LAST = CONFIG.rows - 1;

describe('Word Drop - Board', () => {
  it('creates an empty grid of the configured size', () => {
    const grid = createEmptyGrid();
    expect(grid.length).toBe(CONFIG.rows);
    expect(grid[0]?.length).toBe(CONFIG.cols);
    expect(grid[0]?.[0]).toBeNull();
  });

  it('finds correct drop row for an empty column', () => {
    const grid = createEmptyGrid();
    expect(getDropRow(grid, 3)).toBe(LAST);
  });

  it('finds correct drop row for a partially filled column', () => {
    const grid = createEmptyGrid();
    grid[LAST]![3] = { id: '1', letter: 'A', points: 1 };
    grid[LAST - 1]![3] = { id: '2', letter: 'B', points: 3 };
    expect(getDropRow(grid, 3)).toBe(LAST - 2);
  });

  it('applies gravity to floating letters', () => {
    const grid = createEmptyGrid();
    grid[2]![0] = { id: '1', letter: 'C', points: 3 };
    grid[5]![0] = { id: '2', letter: 'A', points: 1 };

    const { droppedCount, grid: settled } = applyGravity(grid);
    expect(droppedCount).toBe(2);
    expect(settled[LAST]![0]?.letter).toBe('A');
    expect(settled[LAST - 1]![0]?.letter).toBe('C');
    expect(settled[2]![0]).toBeNull();
  });
});
