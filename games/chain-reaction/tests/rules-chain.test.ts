import { describe, expect, it } from 'vitest';
import { applyGravity, popWaves, resolveTap } from '../src/logic/chain';
import { linked } from '../src/logic/rules';
import { boardFrom, values } from './helpers';

const orb = (value: number) => ({ id: value, value });

describe('linked', () => {
  it('links orbs that add up to the target', () => {
    expect(linked(orb(3), orb(7), 10)).toBe(true);
    expect(linked(orb(3), orb(4), 10)).toBe(false);
  });

  it('links multiples (and equal numbers)', () => {
    expect(linked(orb(3), orb(6), 10)).toBe(true);
    expect(linked(orb(8), orb(4), 11)).toBe(true);
    expect(linked(orb(5), orb(5), 11)).toBe(true);
    expect(linked(orb(4), orb(6), 11)).toBe(false);
  });

  it('a 1 links only by sum', () => {
    expect(linked(orb(1), orb(9), 10)).toBe(true);
    expect(linked(orb(1), orb(4), 10)).toBe(false);
    expect(linked(orb(1), orb(1), 10)).toBe(false);
  });
});

describe('popWaves', () => {
  it('pops the tapped orb alone when nothing links', () => {
    const waves = popWaves(boardFrom(['2.3', '...']), { x: 0, y: 5 }, 11);
    expect(waves).toHaveLength(1);
    expect(waves[0]?.pops).toHaveLength(1);
  });

  it('spreads wave by wave and the multiplier grows with each link', () => {
    // 3 -> 6 -> 2 : sum is not 10, so links are multiples (3,6) and (6,2)
    const board = boardFrom(['362']);
    const waves = popWaves(board, { x: 0, y: 6 }, 11);
    expect(waves.map((w) => w.multiplier)).toEqual([1, 2, 3]);
    expect(waves.map((w) => w.pops.map((p) => p.points))).toEqual([[3], [12], [6]]);
  });

  it('pops branching neighbours in the same wave', () => {
    const board = boardFrom(['.2.', '242', '.2.']);
    const waves = popWaves(board, { x: 1, y: 5 }, 11);
    expect(waves[1]?.pops).toHaveLength(4);
    expect(waves).toHaveLength(2);
  });

  it('never pops an orb twice and ignores diagonals', () => {
    const board = boardFrom(['2.', '.2']);
    expect(popWaves(board, { x: 0, y: 5 }, 11)).toHaveLength(1);
    const ring = boardFrom(['22', '22']);
    const waves = popWaves(ring, { x: 0, y: 5 }, 11);
    expect(waves.flatMap((w) => w.pops)).toHaveLength(4);
  });

  it('links by sum through a chain', () => {
    const waves = popWaves(boardFrom(['374']), { x: 0, y: 6 }, 10);
    expect(waves.flatMap((w) => w.pops.map((p) => p.orb.value))).toEqual([3, 7]);
  });

  it('returns nothing for an empty cell', () => {
    expect(popWaves(boardFrom(['2']), { x: 4, y: 0 }, 10)).toEqual([]);
  });
});

describe('applyGravity', () => {
  it('drops orbs into the gaps and reports each fall', () => {
    const board = boardFrom(['2', '3']).set(0, 6, null);
    const { board: after, falls } = applyGravity(board);
    expect(
      values(after)
        .map((row) => row[0])
        .slice(-2),
    ).toEqual([null, 2]);
    expect(falls).toEqual([{ id: 1, x: 0, fromY: 5, toY: 6 }]);
  });

  it('leaves a settled board unchanged', () => {
    const board = boardFrom(['23', '45']);
    expect(applyGravity(board).falls).toEqual([]);
  });
});

describe('resolveTap', () => {
  it('scores waves, removes the popped orbs and settles the rest', () => {
    const board = boardFrom(['5', '2', '4']);
    const result = resolveTap(board, { x: 0, y: 6 }, 11);
    expect(result?.points).toBe(4 + 2 * 2);
    expect(result?.popped).toBe(2);
    expect(
      values(result!.board)
        .map((r) => r[0])
        .slice(-3),
    ).toEqual([null, null, 5]);
    expect(result?.falls).toHaveLength(1);
  });

  it('returns null on an empty cell', () => {
    expect(resolveTap(boardFrom(['2']), { x: 3, y: 0 }, 10)).toBeNull();
  });
});
