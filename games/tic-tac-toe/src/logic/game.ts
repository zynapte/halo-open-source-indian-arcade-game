import { checkWinner, createEmptyBoard, isBoardFull } from './board';
import type { GameModeId, GameState, Player, RoundResult, WinLine } from './types';

export function createGame(mode: string, seed: string): GameState {
  const gameMode = (
    ['streak', 'ai-hard', 'ai-easy', 'pass2', 'grid5'].includes(mode) ? mode : 'streak'
  ) as GameModeId;

  const size = gameMode === 'grid5' ? 5 : 3;
  const winLength = gameMode === 'grid5' ? 4 : 3;

  return {
    mode: gameMode,
    seed,
    size,
    winLength,
    board: createEmptyBoard(size),
    turn: 'X',
    status: 'playing',
    winner: null,
    winLine: null,
    round: 1,
    streak: 0,
    bestStreak: 0,
    score: 0,
    winsX: 0,
    winsO: 0,
    draws: 0,
    lastMove: null,
    moveHistory: [],
  };
}

export function playMove(
  state: GameState,
  index: number,
): { success: boolean; result: RoundResult | null } {
  if (state.status !== 'playing') {
    return { success: false, result: null };
  }
  if (index < 0 || index >= state.board.length || state.board[index] !== null) {
    return { success: false, result: null };
  }

  state.board[index] = state.turn;
  state.lastMove = index;
  state.moveHistory.push(index);

  const win = checkWinner(state.board, state.size, state.winLength);
  if (win) {
    return handleWin(state, win.winner, win.line);
  }

  if (isBoardFull(state.board)) {
    return handleDraw(state);
  }

  state.turn = state.turn === 'X' ? 'O' : 'X';
  return { success: true, result: null };
}

function handleWin(
  state: GameState,
  winner: Player,
  line: WinLine,
): { success: boolean; result: RoundResult } {
  state.winner = winner;
  state.winLine = line;

  if (winner === 'X') {
    state.winsX++;
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);

    const basePts = state.size === 5 ? 150 : 100;
    const streakBonus = state.streak * 50;
    const speedBonus = Math.max(10, 60 - state.moveHistory.length * 4);
    state.score += basePts + streakBonus + speedBonus;
    state.status = 'round-won';
  } else {
    state.winsO++;
    state.streak = 0;
    state.status = state.mode === 'streak' ? 'game-over' : 'round-won';
  }

  return { success: true, result: { winner, winLine: line } };
}

function handleDraw(state: GameState): { success: boolean; result: RoundResult } {
  state.winner = 'draw';
  state.winLine = null;
  state.draws++;
  if (state.mode === 'streak') {
    state.score += 35;
  }
  state.status = 'round-draw';
  return { success: true, result: { winner: 'draw', winLine: null } };
}

export function nextRound(state: GameState): void {
  if (state.status === 'game-over') return;
  state.round++;
  state.board = createEmptyBoard(state.size);
  state.winLine = null;
  state.winner = null;
  state.lastMove = null;
  state.moveHistory = [];
  state.status = 'playing';
  state.turn = state.round % 2 === 1 ? 'X' : 'O';
}

export function isPlayerTurn(state: GameState): boolean {
  if (state.status !== 'playing') return false;
  if (state.mode === 'pass2') return true;
  return state.turn === 'X';
}
