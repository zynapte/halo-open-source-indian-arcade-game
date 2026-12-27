import { describe, expect, it } from 'vitest';
import { findGroups, settle, topOf } from '../src/logic/board';
import { resolveBoard } from '../src/logic/resolve';
import { boardFrom, values } from './helpers';

const bottom = (board: ReturnType<typeof boardFrom>, x: number) =>
  values(board)
    .map((row) => row[x])
    .filter((v) => v !== null);

describe('board helpers', () => {
  it('settles floating tiles and reports whether anything moved', () => {
    const floating = boardFrom(['2', '.', '3']).set(0, 8, null);
    const { board, moved } = settle(floating);
    expect(moved).toBe(true);
    expect(values(board)[8]?.[0]).toBe(2);
    expect(settle(board).moved).toBe(false);
  });

  it('finds connected groups of equal numbers, ignoring singles and diagonals', () => {
    const groups = findGroups(boardFrom(['22.', '.3.', '2.2']));
    expect(groups).toHaveLength(1);
    expect(groups[0]?.cells).toHaveLength(2);
    expect(findGroups(boardFrom(['2.', '.2']))).toHaveLength(0);
  });

  it('knows the top tile of a column', () => {
    expect(topOf(boardFrom(['.', '4', '5']), 0)).toBe(7);
    expect(topOf(boardFrom(['4']), 3)).toBeNull();
  });
});

describe('resolveBoard', () => {
  it('merges a pair into one tile worth the sum', () => {
    const result = resolveBoard(boardFrom(['33']), 99, 10);
    expect(bottom(result.board, 0).concat(bottom(result.board, 1))).toEqual([6]);
    expect(result.chain).toBe(1);
    expect(result.points).toBe(6);
  });

  it('merges a group of three into one tile of three times the value', () => {
    const result = resolveBoard(boardFrom(['222']), 99, 10);
    expect(result.board.entries().map((e) => e.value.value)).toEqual([6]);
    expect(result.points).toBe(6);
  });

  it('keeps the merged tile at the lowest, leftmost cell of the group', () => {
    const result = resolveBoard(boardFrom(['2', '2']), 99, 10);
    const [only] = result.board.entries();
    expect(only).toMatchObject({ x: 0, y: 8 });
  });

  it('chains: each pass raises the multiplier and scores more', () => {
    // 2+2 -> 4, which lands next to another 4 -> 8
    const result = resolveBoard(boardFrom(['2', '2', '4']), 99, 10);
    expect(result.chain).toBe(2);
    expect(result.board.entries().map((e) => e.value.value)).toEqual([8]);
    expect(result.points).toBe(4 * 1 + 8 * 2);
  });

  it('cashes out tiles that reach the target, raises the target, and keeps going', () => {
    const result = resolveBoard(boardFrom(['88']), 16, 10);
    expect(result.cashed).toBe(1);
    expect(result.target).toBe(32);
    expect(result.board.entries()).toHaveLength(0);
    expect(result.points).toBe(16 * 1 + 16 * 2);
    expect(result.steps.map((s) => s.kind)).toEqual(['merge', 'cash']);
  });

  it('cashes several tiles at once and reports each as removed', () => {
    const result = resolveBoard(boardFrom(['8.8']), 8, 10);
    expect(result.steps[0]?.removed).toHaveLength(2);
    expect(result.cashed).toBe(1);
    expect(result.points).toBe(8 * 2 * 2);
  });

  it('records a fall step when tiles hang in the air', () => {
    const floating = boardFrom(['3.', '..']).set(0, 5, { id: 99, value: 3 });
    const result = resolveBoard(floating, 99, 10);
    expect(result.steps[0]?.kind).toBe('fall');
  });

  it('does nothing to a settled board with no merges', () => {
    const result = resolveBoard(boardFrom(['12', '34']), 99, 10);
    expect(result.steps).toEqual([]);
    expect(result.points).toBe(0);
    expect(result.chain).toBe(0);
  });

  it('marks absorbed tiles with the tile they merged into', () => {
    const result = resolveBoard(boardFrom(['33']), 99, 10);
    const merge = result.steps.find((s) => s.kind === 'merge');
    expect(merge?.removed).toHaveLength(1);
    expect(merge?.removed[0]?.into).toBe(merge?.changed[0]);
  });
});
