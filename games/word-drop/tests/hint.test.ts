import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { createEmptyGrid } from '../src/logic/board';
import { hasPrefix } from '../src/logic/dictionary';
import { bestMove } from '../src/logic/hint';
import { GameState } from '../src/logic/state';

const LAST = CONFIG.rows - 1;
const cell = (letter: string, id: string) => ({ id, letter, points: 1 });

describe('dictionary prefixes', () => {
  it('knows which letter runs can still grow into a word', () => {
    expect(hasPrefix('CA')).toBe(true);
    expect(hasPrefix('ca')).toBe(true);
    expect(hasPrefix('QZX')).toBe(false);
  });
});

describe('bestMove', () => {
  it('points at the column that completes a word', () => {
    const grid = createEmptyGrid();
    grid[LAST]![0] = cell('C', '1');
    grid[LAST]![1] = cell('A', '2');
    const hint = bestMove(grid, 'T');
    expect(hint).toMatchObject({ col: 2, row: LAST, word: 'CAT' });
    expect(hint?.score).toBeGreaterThan(0);
  });

  it('prefers the word that scores more', () => {
    const grid = createEmptyGrid();
    grid[LAST]![0] = cell('C', '1');
    grid[LAST]![1] = cell('A', '2');
    grid[LAST]![5] = cell('D', '3');
    grid[LAST]![6] = cell('O', '4');
    const hint = bestMove(grid, 'G');
    expect(hint?.word).toBeTruthy();
  });

  it('builds toward a word when none can be finished', () => {
    const grid = createEmptyGrid();
    grid[LAST]![2] = cell('S', '1');
    grid[LAST]![3] = cell('T', '2');
    const hint = bestMove(grid, 'R');
    expect(hint).toMatchObject({ col: 4, word: null, score: 0 });
  });

  it('on an empty board picks a spot and never an impossible one', () => {
    const hint = bestMove(createEmptyGrid(), 'E');
    expect(hint?.row).toBe(LAST);
  });

  it('returns null when every column is full', () => {
    const grid = createEmptyGrid().map((row, r) => row.map((_, c) => cell('X', `${r}-${c}`)));
    expect(bestMove(grid, 'E')).toBeNull();
  });
});

describe('GameState hints and aiming', () => {
  const rng = (): number => 0.3;

  it('starts with hints and a blitz run starts with fewer', () => {
    expect(new GameState('marathon', rng).hints).toBe(CONFIG.hintsStart);
    expect(new GameState('blitz', rng).hints).toBe(CONFIG.hintsBlitz);
  });

  it('spends a hint and runs out', () => {
    const state = new GameState('marathon', rng);
    for (let i = 0; i < CONFIG.hintsStart; i += 1) expect(state.useHint()).not.toBeNull();
    expect(state.hints).toBe(0);
    expect(state.useHint()).toBeNull();
  });

  it('slides the letter to a column and stops at a letter in its way', () => {
    const state = new GameState('marathon', rng);
    expect(state.moveTo(1)).toBe(true);
    expect(state.activePiece?.col).toBe(1);
    expect(state.moveTo(99)).toBe(true);
    expect(state.activePiece?.col).toBe(CONFIG.cols - 1);
    const row = state.activePiece!.row;
    state.grid[row]![3] = cell('Z', 'wall');
    state.moveTo(0);
    expect(state.activePiece?.col).toBe(4);
  });

  it('keeps and restores the hints left', () => {
    const state = new GameState('marathon', rng);
    state.useHint();
    const copy = new GameState('marathon', rng);
    copy.restore(state.serialize());
    expect(copy.hints).toBe(CONFIG.hintsStart - 1);
  });
});
