import { describe, expect, it } from 'vitest';
import { hasMoves, slideTiles } from '../src/logic/slide';
import type { Tile } from '../src/logic/types';

let nextId = 1;
const tile = (row: number, col: number, value: number): Tile => ({ id: nextId++, value, row, col });
const rowValues = (tiles: Tile[], row: number): number[] =>
  tiles
    .filter((t) => t.row === row)
    .sort((a, b) => a.col - b.col)
    .map((t) => t.value);

describe('slideTiles', () => {
  it('slides tiles to the edge without merging different values', () => {
    const result = slideTiles([tile(0, 2, 2), tile(0, 3, 4)], 4, 'left');
    expect(rowValues(result.tiles, 0)).toEqual([2, 4]);
    expect(result.gained).toBe(0);
    expect(result.moved).toBe(true);
  });

  it('merges equal neighbours once and scores the merged value', () => {
    const result = slideTiles([tile(0, 0, 2), tile(0, 1, 2)], 4, 'left');
    expect(rowValues(result.tiles, 0)).toEqual([4]);
    expect(result.gained).toBe(4);
    expect(result.absorbed).toHaveLength(1);
  });

  it('merges [2,2,2,2] into [4,4] not [8]', () => {
    const row = [0, 1, 2, 3].map((c) => tile(0, c, 2));
    const result = slideTiles(row, 4, 'left');
    expect(rowValues(result.tiles, 0)).toEqual([4, 4]);
    expect(result.gained).toBe(8);
  });

  it('merges [2,2,4] toward the wall as [4,4], not a chain to 8', () => {
    const result = slideTiles([tile(0, 0, 2), tile(0, 1, 2), tile(0, 2, 4)], 4, 'left');
    expect(rowValues(result.tiles, 0)).toEqual([4, 4]);
  });

  it('merges the pair nearest the wall first: [2,2,2] left gives [4,2]', () => {
    const result = slideTiles([tile(0, 0, 2), tile(0, 1, 2), tile(0, 2, 2)], 4, 'left');
    expect(rowValues(result.tiles, 0)).toEqual([4, 2]);
  });

  it('is symmetric for right: [2,2,2] right gives [2,4]', () => {
    const result = slideTiles([tile(0, 1, 2), tile(0, 2, 2), tile(0, 3, 2)], 4, 'right');
    expect(rowValues(result.tiles, 0)).toEqual([2, 4]);
  });

  it('works vertically', () => {
    const result = slideTiles([tile(1, 0, 8), tile(3, 0, 8)], 4, 'up');
    expect(result.tiles).toEqual([expect.objectContaining({ row: 0, col: 0, value: 16 })]);
    const down = slideTiles([tile(0, 1, 4), tile(2, 1, 4)], 4, 'down');
    expect(down.tiles).toEqual([expect.objectContaining({ row: 3, col: 1, value: 8 })]);
  });

  it('reports moved:false when nothing can change', () => {
    const result = slideTiles([tile(0, 0, 2), tile(0, 1, 4)], 4, 'left');
    expect(result.moved).toBe(false);
    expect(result.gained).toBe(0);
  });

  it('does not mutate its input', () => {
    const input = [tile(0, 0, 2), tile(0, 1, 2)];
    const copy = JSON.parse(JSON.stringify(input));
    slideTiles(input, 4, 'left');
    expect(input).toEqual(copy);
  });

  it('keeps the survivor id and reports the absorbed tile at the merge cell', () => {
    const a = tile(0, 0, 2);
    const b = tile(0, 3, 2);
    const result = slideTiles([a, b], 4, 'left');
    expect(result.merged).toEqual([{ id: a.id, value: 4 }]);
    expect(result.absorbed).toEqual([{ id: b.id, row: 0, col: 0 }]);
  });
});

describe('hasMoves', () => {
  const full = (values: number[][]): Tile[] =>
    values.flatMap((row, r) => row.map((value, c) => tile(r, c, value)));

  it('is true while any cell is empty', () => {
    expect(hasMoves([tile(0, 0, 2)], 4)).toBe(true);
  });

  it('is false on a full board with no equal neighbours', () => {
    const board = full([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]);
    expect(hasMoves(board, 4)).toBe(false);
  });

  it('is true on a full board with one equal pair', () => {
    const board = full([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 4],
    ]);
    expect(hasMoves(board, 4)).toBe(true);
  });
});
