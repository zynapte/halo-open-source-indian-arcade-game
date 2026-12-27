import type { Rng } from '@halo/game-sdk';
import { availableMoves, checkWinner, isBoardFull } from './board';
import type { Cell, Player } from './types';

interface SearchContext {
  ai: Player;
  human: Player;
  alpha: number;
  beta: number;
}

const SCORE_WIN = 10;
const OPENINGS = [4, 0, 2, 6, 8] as const;

export function getMinimaxMove(board: Cell[], ai: Player, human: Player, rng: Rng): number {
  const moves = availableMoves(board);
  if (moves.length === 9) {
    return rng.pick(OPENINGS);
  }
  if (moves.length === 8 && board[4] === null) {
    return 4;
  }

  let bestScore = -Infinity;
  const bestMoves: number[] = [];

  for (const move of moves) {
    board[move] = ai;
    const score = search(board, 0, false, { ai, human, alpha: -Infinity, beta: Infinity });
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

function search(board: Cell[], depth: number, isMax: boolean, ctx: SearchContext): number {
  const win = checkWinner(board, 3, 3);
  if (win) {
    return win.winner === ctx.ai ? SCORE_WIN - depth : depth - SCORE_WIN;
  }
  if (isBoardFull(board)) {
    return 0;
  }
  return isMax ? maxSearch(board, depth, ctx) : minSearch(board, depth, ctx);
}

function maxSearch(board: Cell[], depth: number, ctx: SearchContext): number {
  let maxEval = -Infinity;
  let alpha = ctx.alpha;
  for (const move of availableMoves(board)) {
    board[move] = ctx.ai;
    const score = search(board, depth + 1, false, { ...ctx, alpha });
    board[move] = null;
    maxEval = Math.max(maxEval, score);
    alpha = Math.max(alpha, score);
    if (ctx.beta <= alpha) break;
  }
  return maxEval;
}

function minSearch(board: Cell[], depth: number, ctx: SearchContext): number {
  let minEval = Infinity;
  let beta = ctx.beta;
  for (const move of availableMoves(board)) {
    board[move] = ctx.human;
    const score = search(board, depth + 1, true, { ...ctx, beta });
    board[move] = null;
    minEval = Math.min(minEval, score);
    beta = Math.min(beta, score);
    if (beta <= ctx.alpha) break;
  }
  return minEval;
}
