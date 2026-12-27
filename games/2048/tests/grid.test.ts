import { describe, it, expect } from 'vitest';
import { slideTiles, hasMoves } from '../src/logic/slide';
import type { Tile } from '../src/logic/types';

describe('2048 slide logic', () => {
  it('slides tiles to the left', () => {
    const tiles: Tile[] = [
      { id: 1, value: 2, row: 0, col: 2 },
      { id: 2, value: 4, row: 1, col: 3 },
    ];
    const res = slideTiles(tiles, 4, 'left');
    expect(res.moved).toBe(true);
    expect(res.tiles.find((t) => t.id === 1)?.col).toBe(0);
    expect(res.tiles.find((t) => t.id === 2)?.col).toBe(0);
  });

  it('merges identical adjacent tiles and gains score', () => {
    const tiles: Tile[] = [
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 2, row: 0, col: 1 },
    ];
    const res = slideTiles(tiles, 4, 'left');
    expect(res.moved).toBe(true);
    expect(res.gained).toBe(4);
    expect(res.tiles.length).toBe(1);
    expect(res.tiles[0]?.value).toBe(4);
    expect(res.tiles[0]?.col).toBe(0);
  });

  it('does not double merge in single slide [2, 2, 2, 2] -> [4, 4]', () => {
    const tiles: Tile[] = [
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 2, row: 0, col: 1 },
      { id: 3, value: 2, row: 0, col: 2 },
      { id: 4, value: 2, row: 0, col: 3 },
    ];
    const res = slideTiles(tiles, 4, 'left');
    expect(res.moved).toBe(true);
    expect(res.gained).toBe(8);
    expect(res.tiles.length).toBe(2);
    expect(res.tiles.every((t) => t.value === 4)).toBe(true);
  });

  it('checks available moves correctly', () => {
    const fullNoMoves: Tile[] = [];
    let id = 1;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        fullNoMoves.push({ id: id++, value: (r * 4 + c + (r % 2)) * 2 + 2, row: r, col: c });
      }
    }
    expect(hasMoves(fullNoMoves, 4)).toBe(false);

    // With a match
    const t0 = fullNoMoves[0];
    const t1 = fullNoMoves[1];
    if (t0 && t1) t0.value = t1.value;
    expect(hasMoves(fullNoMoves, 4)).toBe(true);
  });
});
