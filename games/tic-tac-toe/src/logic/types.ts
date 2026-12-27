export type Player = 'X' | 'O';
export type Cell = Player | null;

export type GameModeId = 'streak' | 'ai-hard' | 'ai-easy' | 'pass2' | 'grid5';

export type GameStatus = 'playing' | 'round-won' | 'round-draw' | 'game-over';

export interface WinLine {
  cells: number[];
  type: 'row' | 'col' | 'diag-main' | 'diag-anti';
  startIndex: number;
  endIndex: number;
}

export interface RoundResult {
  winner: Player | 'draw';
  winLine: WinLine | null;
}

export interface GameState {
  mode: GameModeId;
  seed: string;
  size: number; // 3 for classic, 5 for 5x5
  winLength: number; // 3 in 3x3, 4 in 5x5
  board: Cell[];
  turn: Player;
  status: GameStatus;
  winner: Player | 'draw' | null;
  winLine: WinLine | null;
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
