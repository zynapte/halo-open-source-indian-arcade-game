import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import {
  isAdjacent,
  isValidSwap,
  SIZE,
  shuffleBoard,
  hasMoves,
  swapCells,
} from '../src/logic/board';
import { createState, spendMove, startLevel } from '../src/logic/game';
import { creditClear, goalProgress, levelWon } from '../src/logic/goals';
import { applyClear, collapse, resolveBombSwap, resolveMatches } from '../src/logic/resolve';
import type { GameState } from '../src/logic/types';

const SWAPS = Array.from({ length: SIZE }, (_, a) =>
  Array.from({ length: SIZE }, (_, b) => [a, b] as const).filter(
    ([x, y]) => x < y && isAdjacent(x, y),
  ),
).flat();

/** One move with all its cascades, exactly as the director resolves it. */
function play(state: GameState, [a, b]: readonly [number, number], seed: string): GameState {
  const rng = createRng(seed);
  let next = { ...spendMove(state), board: swapCells(state.board, a, b) };
  let cascade = 1;
  let result =
    resolveBombSwap(next.board, a, b, cascade) ?? resolveMatches(next.board, [a, b], cascade);
  while (result) {
    const { cleared: cells, points } = result;
    next = creditClear(next, next.board, { cells, points, cascade });
    next = { ...next, board: collapse(applyClear(next.board, result), rng, next.kinds).board };
    cascade += 1;
    result = resolveMatches(next.board, null, cascade);
  }
  return hasMoves(next.board) ? next : { ...next, board: shuffleBoard(next.board, rng) };
}

const progress = (s: GameState): number =>
  s.goals.reduce((sum, g) => sum + Math.min(1, goalProgress(g, s.levelScore)), 0) +
  s.levelScore / 1e6;

/** A plain player: always takes the move that advances the goals most right now. */
function wins(level: number, seed: string): boolean {
  const rng = createRng(seed);
  let state = startLevel(createState('journey', seed, rng), level, rng);
  for (let move = 0; !levelWon(state) && (state.movesLeft ?? 0) > 0; move += 1) {
    const outcomes = SWAPS.filter(([a, b]) => isValidSwap(state.board, a, b)).map((swap) =>
      play(state, swap, `${seed}:${move}`),
    );
    state = outcomes.reduce((a, b) => (progress(b) > progress(a) ? b : a));
  }
  return levelWon(state);
}

export const winRate = (level: number, runs: number): number =>
  Array.from({ length: runs }, (_, i) => wins(level, `w${level}-${i}`)).filter(Boolean).length /
  runs;

describe('journey stays winnable', () => {
  it('for a simple greedy player at low and very high levels', () => {
    const rates = [1, 5, 10, 20, 30, 50, 100].map((n) => [n, winRate(n, 40)] as const);
    console.log('WINRATES', JSON.stringify(rates));
    for (const [level, rate] of rates) expect([level, rate >= 0.3]).toEqual([level, true]);
  }, 300_000);
});
