import { describe, expect, it } from 'vitest';
import {
  clearLines,
  createEmptyGrid,
  fits,
  ghostY,
  isEmptyGrid,
  isLockOut,
  lockInto,
} from '../src/logic/board';
import { detectSpin } from '../src/logic/spin';
import { gridFrom, piece } from './helpers';

describe('board', () => {
  it('rejects pieces outside the walls and floor', () => {
    const grid = createEmptyGrid();
    expect(fits(grid, piece('O', -1, 5))).toBe(false);
    expect(fits(grid, piece('O', 9, 5))).toBe(false);
    expect(fits(grid, piece('O', 4, 21))).toBe(false);
    expect(fits(grid, piece('O', 4, 20))).toBe(true);
  });

  it('computes the ghost row', () => {
    expect(ghostY(createEmptyGrid(), piece('O', 4, 0))).toBe(20);
    expect(ghostY(gridFrom(['XXXXXXXXXX']), piece('O', 4, 0))).toBe(19);
  });

  it('locks a piece into a new grid without mutating the old one', () => {
    const grid = createEmptyGrid();
    const next = lockInto(grid, piece('O', 4, 20));
    expect(isEmptyGrid(grid)).toBe(true);
    expect(next[20]?.[4]).toBe('O');
  });

  it('clears full rows, drops the rest and reports the cleared indices', () => {
    const grid = gridFrom(['X.........', 'XXXXXXXXXX', 'XXXXXXXXXX']);
    const { grid: after, rows } = clearLines(grid);
    expect(rows).toEqual([20, 21]);
    expect(after[21]?.[0]).toBe('I');
    expect(after[21]?.filter(Boolean)).toHaveLength(1);
    expect(after).toHaveLength(22);
  });

  it('detects lock-out when a piece rests fully in the hidden rows', () => {
    expect(isLockOut(piece('O', 4, 0))).toBe(true);
    expect(isLockOut(piece('O', 4, 1))).toBe(false);
  });
});

describe('T-spin detection', () => {
  const pad = (rows: string[]) => gridFrom(rows.map((row) => row.padEnd(10, '.')));
  // T at (0,19): its 3x3 box covers rows 19-21, corners (0,19) (2,19) (0,21) (2,21).
  const FULL = pad(['X.X', '...', 'X..']);
  const MINI = pad(['X..', '...', 'X.X']);
  const TWO = pad(['X..', '...', '...']);

  it('needs a T whose last move was a rotation', () => {
    expect(detectSpin(FULL, piece('T', 0, 19), false, 0)).toBe('none');
    expect(detectSpin(FULL, piece('L', 0, 19), true, 0)).toBe('none');
  });

  it('is a full T-spin when both front corners and a back corner are filled', () => {
    expect(detectSpin(FULL, piece('T', 0, 19), true, 0)).toBe('full');
  });

  it('is a mini when only one front corner is filled', () => {
    expect(detectSpin(MINI, piece('T', 0, 19), true, 0)).toBe('mini');
  });

  it('upgrades a mini to full when the 5th kick was used', () => {
    expect(detectSpin(MINI, piece('T', 0, 19), true, 4)).toBe('full');
  });

  it('is not a spin with fewer than three corners filled', () => {
    expect(detectSpin(TWO, piece('T', 0, 19), true, 0)).toBe('none');
  });

  it('counts walls as filled corners', () => {
    // T at x=-1: both left corners are outside the wall; fill the right back corner.
    const grid = pad(['...', '...', '.X.']);
    expect(detectSpin(grid, piece('T', -1, 19), true, 0)).toBe('mini');
  });
});
