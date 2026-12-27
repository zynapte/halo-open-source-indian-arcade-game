import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import {
  createBoard,
  findHint,
  findRuns,
  idx,
  isValidSwap,
  plain,
  shuffleBoard,
  SIZE,
} from '../src/logic/board';
import { applyClear, collapse, resolveBombSwap, resolveMatches } from '../src/logic/resolve';
import { createState, isOver, spendMove } from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import type { Board, GameState } from '../src/logic/types';

const rng = (s = 'x') => createRng(s);

/** A matchless board: kind depends on a diagonal pattern. */
function calm(): Board {
  return Array.from({ length: SIZE }, (_, i) =>
    plain(((i % CONFIG.cols) + 2 * Math.floor(i / CONFIG.cols)) % 5),
  );
}

describe('board', () => {
  it('creates matchless, playable boards deterministically', () => {
    const a = createBoard(rng('a'));
    expect(findRuns(a)).toHaveLength(0);
    expect(findHint(a)).not.toBeNull();
    expect(createBoard(rng('a'))).toEqual(a);
  });

  it('shuffle keeps the candies and removes matches', () => {
    const b = calm();
    const s = shuffleBoard(b, rng('s'));
    expect(findRuns(s)).toHaveLength(0);
    const count = (x: Board) =>
      x
        .map((c) => c?.kind)
        .sort()
        .join();
    expect(count(s)).toBe(count(b));
  });

  it('only accepts swaps that match', () => {
    const b = calm();
    b[idx(0, 0)] = plain(5);
    b[idx(1, 0)] = plain(5);
    b[idx(3, 0)] = plain(5);
    b[idx(2, 0)] = plain(0);
    b[idx(2, 1)] = plain(5);
    expect(isValidSwap(b, idx(2, 0), idx(2, 1))).toBe(true);
    expect(isValidSwap(b, idx(0, 0), idx(0, 1))).toBe(false);
    expect(isValidSwap(b, idx(0, 0), idx(2, 0))).toBe(false);
  });
});

describe('resolve', () => {
  it('clears a three and scales points by cascade', () => {
    const b = calm();
    [0, 1, 2].forEach((c) => (b[idx(c, 7)] = plain(5)));
    const one = resolveMatches(b, null, 1);
    const two = resolveMatches(b, null, 2);
    expect(one?.cleared.sort()).toEqual([idx(0, 7), idx(1, 7), idx(2, 7)]);
    expect(two!.points).toBe(one!.points * 2);
    expect(resolveMatches(calm(), null, 1)).toBeNull();
  });

  it('makes striped, wrapped and bomb candies from bigger shapes', () => {
    const four = calm();
    [0, 1, 2, 3].forEach((c) => (four[idx(c, 7)] = plain(5)));
    const r4 = resolveMatches(four, [idx(1, 7), idx(1, 6)], 1)!;
    expect(r4.created.get(idx(1, 7))?.special).toBe('v');
    expect(r4.cleared).toHaveLength(3);

    const five = calm();
    [0, 1, 2, 3, 4].forEach((c) => (five[idx(c, 7)] = plain(5)));
    expect([...resolveMatches(five, null, 1)!.created.values()][0]).toEqual({
      kind: -1,
      special: 'bomb',
    });

    const el = calm();
    [0, 1, 2].forEach((c) => (el[idx(c, 7)] = plain(5)));
    [5, 6].forEach((r) => (el[idx(0, r)] = plain(5)));
    expect([...resolveMatches(el, null, 1)!.created.values()][0]?.special).toBe('wrap');
  });

  it('fires a striped candy caught in a match along its row', () => {
    const b = calm();
    [0, 1, 2].forEach((c) => (b[idx(c, 7)] = plain(5)));
    b[idx(1, 7)] = { kind: 5, special: 'h' };
    const r = resolveMatches(b, null, 1)!;
    expect(r.cleared).toHaveLength(CONFIG.cols);
    expect(r.fired).toBe(1);
  });

  it('colour bomb wipes one colour', () => {
    const b = calm();
    b[idx(0, 0)] = { kind: -1, special: 'bomb' };
    const target = b[idx(1, 0)]!.kind;
    const expected = b.filter((c) => c?.kind === target).length + 1;
    expect(resolveBombSwap(b, idx(0, 0), idx(1, 0), 1)!.cleared).toHaveLength(expected);
  });

  it('collapse fills every hole, deterministically, with correct drop distances', () => {
    const b = calm();
    const res = resolveMatches(
      (() => {
        const x = [...b];
        [0, 1, 2].forEach((c) => (x[idx(c, 7)] = plain(5)));
        return x;
      })(),
      null,
      1,
    )!;
    const cleared = applyClear(b, res);
    const holes = cleared.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    expect(holes.length).toBeGreaterThan(0);
    const a = collapse(cleared, rng('f'));
    expect(a.board.every((c) => c !== null)).toBe(true);
    expect(collapse(cleared, rng('f'))).toEqual(a);
    expect(a.drops[idx(0, 7)]).toBe(1);
  });
});

describe('state', () => {
  it('sets up each mode and ends when moves or time run out', () => {
    const classic = createState('classic', 's', rng());
    expect(classic.movesLeft).toBe(CONFIG.classicMoves);
    expect(createState('timed', 's', rng()).timeLeftMs).toBe(CONFIG.timedMs);
    let s: GameState = { ...classic, movesLeft: 1 };
    expect(isOver(s)).toBe(false);
    s = spendMove(s);
    expect(isOver(s)).toBe(true);
  });

  it('round-trips and rejects corrupt saves', () => {
    const s = createState('classic', 's', rng());
    expect(restoreRun(serializeRun(s))).toEqual(s);
    expect(restoreRun({ version: 2, state: { ...s, board: s.board.slice(1) } })).toBeNull();
    expect(restoreRun({ version: 2, state: { ...s, score: -3 } })).toBeNull();
    expect(restoreRun(null)).toBeNull();
  });
});

describe('resume after real frame steps', () => {
  it('keeps a timed run whose clock is not a whole number', () => {
    const state = { ...createState('timed', 's', rng()), timeLeftMs: 59_983.333333 };
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(state))));
    expect(restored?.timeLeftMs).toBe(state.timeLeftMs);
  });
});
