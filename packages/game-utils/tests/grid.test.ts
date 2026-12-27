import { describe, it, expect } from 'vitest';
import { Grid } from '../src/grid';

describe('Grid', () => {
  it('initializes and gets/sets values immutably', () => {
    const grid = new Grid<number>(3, 3);
    expect(grid.get(1, 1)).toBeNull();

    const next = grid.set(1, 1, 42);
    expect(grid.get(1, 1)).toBeNull(); // immutable
    expect(next.get(1, 1)).toBe(42);
  });

  it('bounds checking works properly', () => {
    const grid = new Grid<number>(2, 2);
    expect(grid.inBounds(0, 0)).toBe(true);
    expect(grid.inBounds(1, 1)).toBe(true);
    expect(grid.inBounds(2, 2)).toBe(false);
    expect(grid.inBounds(-1, 0)).toBe(false);
    expect(() => grid.set(2, 2, 1)).toThrow();
  });

  it('returns rows and cols correctly', () => {
    let grid = new Grid<number>(2, 2);
    grid = grid.set(0, 0, 1).set(1, 0, 2).set(0, 1, 3).set(1, 1, 4);

    expect(grid.rows()).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(grid.cols()).toEqual([
      [1, 3],
      [2, 4],
    ]);
  });

  it('lists in-bounds orthogonal neighbours', () => {
    const grid = new Grid<number>(3, 3);
    expect(grid.neighbors4(0, 0)).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 0 },
    ]);
    expect(grid.neighbors4(1, 1)).toHaveLength(4);
  });

  it('lists non-empty cells with their coordinates', () => {
    const grid = new Grid<number>(2, 2).set(1, 0, 5).set(0, 1, 7);
    expect(grid.entries()).toEqual([
      { x: 1, y: 0, value: 5 },
      { x: 0, y: 1, value: 7 },
    ]);
  });
});
