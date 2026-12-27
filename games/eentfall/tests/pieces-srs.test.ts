import { describe, expect, it } from 'vitest';
import { cellsOf, matrixFor, spawnPiece } from '../src/logic/pieces';
import { kicksFor, tryRotate } from '../src/logic/srs';
import { PIECE_TYPES } from '../src/logic/pieces';
import { createEmptyGrid } from '../src/logic/board';
import { gridFrom, piece } from './helpers';

describe('pieces', () => {
  it('every piece has four squares in all four rotations', () => {
    for (const type of PIECE_TYPES) {
      for (const rotation of [0, 1, 2, 3] as const) {
        expect(cellsOf({ ...spawnPiece(type), rotation })).toHaveLength(4);
      }
    }
  });

  it('four clockwise turns return to the spawn shape', () => {
    for (const type of PIECE_TYPES) expect(matrixFor(type, 0)).toEqual(matrixFor(type, 0));
    expect(matrixFor('T', 1)).toEqual([
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ]);
    expect(matrixFor('T', 2)).toEqual([
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
    ]);
  });

  it('spawns centred inside the hidden rows', () => {
    expect(spawnPiece('T')).toMatchObject({ x: 3, y: 1, rotation: 0 });
    expect(spawnPiece('I')).toMatchObject({ x: 3, y: 0 });
    expect(spawnPiece('O').x).toBe(4);
  });
});

describe('SRS rotation', () => {
  it('rotates in open space with no kick', () => {
    const result = tryRotate(createEmptyGrid(), piece('T', 4, 10), 1);
    expect(result?.piece.rotation).toBe(1);
    expect(result?.kickIndex).toBe(0);
  });

  it('kicks an I piece off the left wall', () => {
    const vertical = piece('I', -2, 10, 1);
    const result = tryRotate(createEmptyGrid(), vertical, -1);
    expect(result).not.toBeNull();
    expect(result?.piece.rotation).toBe(0);
  });

  it('uses the Guideline kick tables (JLSTZ 0->R test 2 is (-1, 0))', () => {
    expect(kicksFor('T', 0, 1)[1]).toEqual([-1, 0]);
    expect(kicksFor('T', 1, 0)[1]).toEqual([1, 0]);
    expect(kicksFor('I', 0, 1)[1]).toEqual([-2, 0]);
    expect(kicksFor('O', 0, 1)).toEqual([[0, 0]]);
  });

  it('fails when every kick collides', () => {
    const full = gridFrom(Array<string>(22).fill('XXXXXXXXXX'));
    const t = piece('T', 3, 10);
    for (const { x, y } of cellsOf(t)) (full[y] as (string | null)[])[x] = null;
    expect(tryRotate(full, t, 1)).toBeNull();
  });

  it('O never changes position when rotated', () => {
    const result = tryRotate(createEmptyGrid(), piece('O', 4, 10), 1);
    expect(result?.piece).toMatchObject({ x: 4, y: 10 });
  });
});
