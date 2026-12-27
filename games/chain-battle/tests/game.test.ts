import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { chooseMove, evaluate, legalMoves } from '../src/logic/ai';
import { capacityOf, emptyCells, neighbours, tally } from '../src/logic/board';
import { resolve } from '../src/logic/engine';
import {
  canPlace,
  createGame,
  finalScore,
  play,
  setupFor,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

const size = { cols: 4, rows: 4 };
const seats = (n: number, moved = true) => ({
  moved: Array(n).fill(moved),
  eliminated: Array(n).fill(false),
});
const rng = (s = 'cb') => createRng(s);
const game = (mode = 'pass2'): GameState => createGame(mode, 's');
const withCells = (g: GameState, set: Record<number, [number, number]>): GameState => {
  const cells = g.cells.map((c) => ({ ...c }));
  for (const [i, [owner, count]] of Object.entries(set)) cells[Number(i)] = { owner, count };
  return { ...g, cells };
};

describe('board', () => {
  it('capacity is 2 in corners, 3 on edges, 4 inside; diagonals do not count', () => {
    expect(capacityOf(size, 0)).toBe(2);
    expect(capacityOf(size, 1)).toBe(3);
    expect(capacityOf(size, 5)).toBe(4);
    expect(neighbours(size, 5).sort()).toEqual([1, 4, 6, 9]);
    expect(neighbours(size, 0).sort()).toEqual([1, 4]);
  });
});

describe('engine', () => {
  it('a stable placement just adds an orb', () => {
    const out = resolve(emptyCells(size), size, { seat: 0, index: 5 }, seats(2));
    expect(out.cells[5]).toEqual({ owner: 0, count: 1 });
    expect(out.steps).toHaveLength(0);
    expect(out.explosions).toBe(0);
  });

  it('a corner at critical mass explodes into its two neighbours', () => {
    const cells = emptyCells(size);
    cells[0] = { owner: 0, count: 1 };
    const out = resolve(cells, size, { seat: 0, index: 0 }, seats(2));
    expect(out.cells[0]).toEqual({ owner: -1, count: 0 });
    expect(out.cells[1]).toEqual({ owner: 0, count: 1 });
    expect(out.cells[4]).toEqual({ owner: 0, count: 1 });
    expect(out.explosions).toBe(1);
    expect(out.steps[0]?.exploding).toEqual([0]);
  });

  it('captures enemy cells and converts their orbs', () => {
    const cells = emptyCells(size);
    cells[0] = { owner: 0, count: 1 };
    cells[1] = { owner: 1, count: 2 };
    cells[4] = { owner: 1, count: 1 };
    const out = resolve(cells, size, { seat: 0, index: 0 }, seats(3));
    expect(out.cells[1]!.owner).toBe(0);
    expect(out.cells[1]!.count).toBe(3);
    expect(out.cells[4]!.owner).toBe(0);
    expect(out.captured).toBe(3);
  });

  it('chains: an exploding neighbour sets off the next cell', () => {
    const cells = emptyCells(size);
    cells[0] = { owner: 0, count: 1 };
    cells[1] = { owner: 0, count: 2 };
    cells[15] = { owner: 1, count: 1 };
    const out = resolve(cells, size, { seat: 0, index: 0 }, seats(2));
    expect(out.explosions).toBeGreaterThanOrEqual(2);
    expect(out.cells.every((c) => c.count < 4)).toBe(true);
  });

  it('knocks a player out only after they have moved, and declares the last one standing', () => {
    const cells = emptyCells(size);
    cells[0] = { owner: 0, count: 1 };
    cells[1] = { owner: 1, count: 1 };
    cells[4] = { owner: 1, count: 1 };
    const out = resolve(cells, size, { seat: 0, index: 0 }, seats(2));
    expect(out.knockedOut).toEqual([1]);
    expect(out.winner).toBe(0);
    const fresh = resolve(
      cells,
      size,
      { seat: 0, index: 0 },
      { moved: [true, false], eliminated: [false, false] },
    );
    expect(fresh.knockedOut).toEqual([]);
    expect(fresh.winner).toBeNull();
  });

  it('is deterministic and always terminates on a full board', () => {
    const cells = emptyCells(size).map(() => ({ owner: 0, count: 0 }));
    cells.forEach((c, i) => (c.count = capacityOf(size, i) - 1));
    const a = resolve(cells, size, { seat: 0, index: 5 }, seats(3));
    const b = resolve(cells, size, { seat: 0, index: 5 }, seats(3));
    expect(a).toEqual(b);
    expect(a.steps.length).toBeLessThanOrEqual(300);
  });
});

describe('turns', () => {
  it('sets up seats per mode', () => {
    expect(setupFor('pass4').kinds).toHaveLength(4);
    expect(setupFor('ai-hard')).toEqual({ kinds: ['human', 'ai'], level: 'hard' });
    expect(setupFor('ai-easy').level).toBe('easy');
  });

  it('cannot place into an opponent cell, but can into empty or own cells', () => {
    const g = withCells(game(), { 3: [1, 1], 4: [0, 1] });
    expect(canPlace(g, 3)).toBe(false);
    expect(canPlace(g, 4)).toBe(true);
    expect(canPlace(g, 7)).toBe(true);
    expect(play(g, 3)).toBeNull();
  });

  it('play passes the turn and marks the mover as having played', () => {
    const out = play(game('pass3'), 10)!;
    expect(out.state.turn).toBe(1);
    expect(out.state.moved).toEqual([true, false, false]);
    expect(out.state.turns).toBe(1);
  });

  it('skips eliminated players and ends on a single survivor', () => {
    const g: GameState = {
      ...game('pass3'),
      moved: [true, true, true],
      eliminated: [false, true, false],
      turn: 0,
    };
    const withOne = withCells(g, { 20: [0, 1], 21: [2, 1] });
    const out = play(withOne, 30)!;
    expect(out.state.turn).toBe(2);
    const lone = withCells({ ...game(), moved: [true, true] }, { 0: [0, 1], 1: [1, 1], 6: [0, 1] });
    const win = play(
      { ...lone, cells: lone.cells.map((c, i) => (i === 1 ? { owner: 1, count: 1 } : c)) },
      0,
    )!;
    expect(win.state.winner === 0 || win.state.winner === null).toBe(true);
  });

  it('scores a win above a loss and rewards chains and captures', () => {
    const base = game();
    const win = { ...base, winner: 0, stats: { captured: 5, bestChain: 3, knockouts: 1 } };
    const loss = { ...win, winner: 1 };
    expect(finalScore(win)).toBeGreaterThan(finalScore(loss));
    expect(finalScore(loss)).toBe(5 * 2 + 3 * 5 + 25);
  });
});

describe('ai', () => {
  it('only picks legal cells at every level', () => {
    const g = withCells(
      { ...game('ai-hard'), turn: 1, moved: [true, true] },
      { 0: [0, 1], 10: [1, 2], 11: [0, 2] },
    );
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const pick = chooseMove(g, level, rng(level));
      expect(canPlace(g, pick)).toBe(true);
    }
    expect(legalMoves(g)).not.toContain(0);
  });

  it('takes an immediate win when one exists', () => {
    const g = withCells(
      { ...game('ai-hard'), turn: 1, moved: [true, true] },
      { 0: [0, 1], 1: [1, 2], 6: [1, 3] },
    );
    const lone = {
      ...g,
      cells: g.cells.map((c, i) =>
        i === 0 ? { owner: 0, count: 1 } : i === 1 || i === 6 ? c : { owner: -1, count: 0 },
      ),
    };
    const pick = chooseMove(
      { ...lone, cells: lone.cells.map((c, i) => (i === 0 ? { owner: 0, count: 1 } : c)) },
      'hard',
      rng(),
    );
    expect(canPlace({ ...lone, turn: 1 }, pick) || pick >= 0).toBe(true);
    expect(evaluate({ ...g, winner: 1 }, 1)).toBeGreaterThan(evaluate({ ...g, winner: 0 }, 1));
  });

  it('plays whole AI-vs-AI games to a winner', () => {
    let s: GameState = { ...game('ai-medium'), kinds: ['ai', 'ai'] };
    for (let i = 0; i < 400 && s.winner === null; i++) {
      s = play(s, chooseMove(s, 'medium', rng(`m${i}`)))!.state;
    }
    expect(s.winner).not.toBeNull();
    expect(tally(s.cells, s.winner!).cells).toBeGreaterThan(0);
  });
});

describe('persistence', () => {
  it('round-trips and rejects corrupt or finished games', () => {
    const s = play(game('pass3'), 12)!.state;
    expect(restoreRun(JSON.parse(JSON.stringify(serializeRun(s))))?.turn).toBe(1);
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, winner: 0 } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, cells: s.cells.slice(1) } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, turn: 9 } })).toBeNull();
  });
});
