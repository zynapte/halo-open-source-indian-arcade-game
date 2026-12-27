import type { Rng } from '@halo/game-sdk';
import { availableMoves, checkWinner } from './board';
import { getMinimaxMove } from './minimax';
import { getTacticalMove } from './tactical';
import type { Cell, GameState, Player } from './types';

export function findWinningMove(
  board: Cell[],
  player: Player,
  size: number,
  winLength: number,
): number | null {
  for (const move of availableMoves(board)) {
    board[move] = player;
    const win = checkWinner(board, size, winLength);
    board[move] = null;
    if (win && win.winner === player) {
      return move;
    }
  }
  return null;
}

export function chooseAiMove(state: GameState, rng: Rng): number {
  const { board, size, winLength, turn } = state;
  const moves = availableMoves(board);
  if (moves.length === 0) return -1;
  if (moves.length === 1) return moves[0]!;

  const ai = turn;
  const human: Player = ai === 'X' ? 'O' : 'X';
  const difficulty = getDifficulty(state);

  if (difficulty === 'easy') {
    return chooseEasyMove(state, ai, human, rng);
  }

  // Check immediate win or block first
  const win = findWinningMove(board, ai, size, winLength);
  if (win !== null) return win;
  const block = findWinningMove(board, human, size, winLength);
  if (block !== null) return block;

  if (difficulty === 'medium' && size === 3) {
    return chooseMediumMove(board, rng);
  }

  if (size === 3) {
    return getMinimaxMove(board, ai, human, rng);
  }

  return getTacticalMove(board, { size, winLength, ai, human }, rng);
}

function getDifficulty(state: GameState): 'easy' | 'medium' | 'hard' {
  if (state.mode === 'ai-easy') return 'easy';
  if (state.mode === 'ai-hard') return 'hard';
  if (state.mode === 'streak') {
    if (state.round <= 2) return 'easy';
    if (state.round <= 4) return 'medium';
    return 'hard';
  }
  return state.round <= 2 ? 'medium' : 'hard';
}

function chooseEasyMove(state: GameState, ai: Player, human: Player, rng: Rng): number {
  const moves = availableMoves(state.board);
  if (rng.chance(0.55)) {
    return rng.pick(moves);
  }
  const win = findWinningMove(state.board, ai, state.size, state.winLength);
  if (win !== null) return win;
  const block = findWinningMove(state.board, human, state.size, state.winLength);
  if (block !== null) return block;
  return rng.pick(moves);
}

function chooseMediumMove(board: Cell[], rng: Rng): number {
  const moves = availableMoves(board);
  if (rng.chance(0.2)) {
    return rng.pick(moves);
  }
  if (board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
  if (corners.length > 0) return rng.pick(corners);
  return rng.pick(moves);
}
