import type { Cell, GameModeId, GameState } from './types';

export interface SavedRun {
  v: 1;
  mode: string;
  seed: string;
  size: number;
  winLength: number;
  board: (string | null)[];
  turn: string;
  status: string;
  round: number;
  streak: number;
  bestStreak: number;
  score: number;
  winsX: number;
  winsO: number;
  draws: number;
  lastMove: number | null;
  moveHistory: number[];
}

export function serializeRun(state: GameState): SavedRun {
  return {
    v: 1,
    mode: state.mode,
    seed: state.seed,
    size: state.size,
    winLength: state.winLength,
    board: [...state.board],
    turn: state.turn,
    status: state.status,
    round: state.round,
    streak: state.streak,
    bestStreak: state.bestStreak,
    score: state.score,
    winsX: state.winsX,
    winsO: state.winsO,
    draws: state.draws,
    lastMove: state.lastMove,
    moveHistory: [...state.moveHistory],
  };
}

const num = (v: unknown, fallback: number): number => (typeof v === 'number' ? v : fallback);

const VALID_MODES = new Set(['ai-hard', 'ai-easy', 'pass2', 'grid5']);

function parseMode(m: unknown): GameModeId {
  return typeof m === 'string' && VALID_MODES.has(m) ? (m as GameModeId) : 'streak';
}

function restoreStats(
  s: Partial<SavedRun>,
): Pick<GameState, 'round' | 'streak' | 'bestStreak' | 'score' | 'winsX' | 'winsO' | 'draws'> {
  return {
    round: num(s.round, 1),
    streak: num(s.streak, 0),
    bestStreak: num(s.bestStreak, 0),
    score: num(s.score, 0),
    winsX: num(s.winsX, 0),
    winsO: num(s.winsO, 0),
    draws: num(s.draws, 0),
  };
}

function isValidSaved(s: Partial<SavedRun>): s is SavedRun {
  return (
    s.v === 1 &&
    typeof s.mode === 'string' &&
    typeof s.seed === 'string' &&
    Array.isArray(s.board) &&
    typeof s.size === 'number'
  );
}

function restoreBoard(board: (string | null)[]): Cell[] {
  return board.map((c) => (c === 'X' || c === 'O' ? c : null));
}

export function restoreRun(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<SavedRun>;
  if (!isValidSaved(s)) return null;

  return {
    mode: parseMode(s.mode),
    seed: s.seed,
    size: s.size,
    winLength: num(s.winLength, 3),
    board: restoreBoard(s.board),
    turn: s.turn === 'O' ? 'O' : 'X',
    status: (s.status as GameState['status']) ?? 'playing',
    winner: null,
    winLine: null,
    lastMove: typeof s.lastMove === 'number' ? s.lastMove : null,
    moveHistory: Array.isArray(s.moveHistory) ? s.moveHistory : [],
    ...restoreStats(s),
  };
}
