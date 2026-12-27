import type { Rng } from '@halo/game-sdk';
import { availableMoves } from './board';
import type { Cell, Player } from './types';

interface TacticalContext {
  size: number;
  winLength: number;
  ai: Player;
  human: Player;
}

interface RayPos {
  r: number;
  c: number;
  dr: number;
  dc: number;
}

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function getTacticalMove(board: Cell[], ctx: TacticalContext, rng: Rng): number {
  const moves = availableMoves(board);
  const center = (ctx.size - 1) / 2;

  let bestScore = -Infinity;
  const bestMoves: number[] = [];

  for (const move of moves) {
    const r = Math.floor(move / ctx.size);
    const c = move % ctx.size;
    const distToCenter = Math.abs(r - center) + Math.abs(c - center);
    let score = (ctx.size - distToCenter) * 2;

    board[move] = ctx.ai;
    score += scoreMove(board, move, ctx.winLength, ctx.ai) * 3;
    board[move] = null;

    board[move] = ctx.human;
    score += scoreMove(board, move, ctx.winLength, ctx.human) * 2.5;
    board[move] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMoves.length = 0;
      bestMoves.push(move);
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return rng.pick(bestMoves);
}

function scoreMove(board: Cell[], move: number, winLength: number, player: Player): number {
  let score = 0;
  for (const dir of DIRECTIONS) {
    score += evaluateLine(board, move, { dir, winLength, player });
  }
  return score;
}

interface LineEvalOptions {
  dir: readonly [number, number];
  winLength: number;
  player: Player;
}

function evaluateLine(board: Cell[], move: number, opts: LineEvalOptions): number {
  const size = Math.round(Math.sqrt(board.length));
  const r = Math.floor(move / size);
  const c = move % size;
  const { dir, winLength, player } = opts;

  const fwd = scanRay(board, { r, c, dr: dir[0], dc: dir[1] }, winLength, player);
  const bwd = scanRay(board, { r, c, dr: -dir[0], dc: -dir[1] }, winLength, player);

  const count = 1 + fwd.count + bwd.count;
  const openEnds = (fwd.open ? 1 : 0) + (bwd.open ? 1 : 0);

  if (count >= winLength) return 1000;
  if (count === winLength - 1 && openEnds > 0) return 200 * openEnds;
  if (count === winLength - 2 && openEnds > 1) return 40;
  return count * 5;
}

function scanRay(
  board: Cell[],
  pos: RayPos,
  winLength: number,
  player: Player,
): { count: number; open: boolean } {
  const size = Math.round(Math.sqrt(board.length));
  let count = 0;
  let open = false;

  for (let step = 1; step < winLength; step++) {
    const nr = pos.r + pos.dr * step;
    const nc = pos.c + pos.dc * step;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
    const cell = board[nr * size + nc];
    if (cell === player) {
      count++;
    } else if (cell === null) {
      open = true;
      break;
    } else {
      break;
    }
  }

  return { count, open };
}
