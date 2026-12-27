import { CONFIG } from '../config';
import type { Grid } from './board';
import type { ActivePiece, GameState } from './state';

export interface WordDropSaved {
  grid: Grid;
  activePiece: ActivePiece | null;
  queue: string[];
  holdLetter: string | null;
  canHold: boolean;
  hints?: number;
  score: number;
  wordsCleared: number;
  bestWord: string;
  level: number;
  startLevel: number;
  timeLeftMs: number;
  gameOver: boolean;
  won: boolean;
  mode: string;
}

type Restored = Pick<
  WordDropSaved,
  | 'activePiece'
  | 'holdLetter'
  | 'canHold'
  | 'hints'
  | 'score'
  | 'wordsCleared'
  | 'bestWord'
  | 'level'
  | 'startLevel'
  | 'timeLeftMs'
  | 'gameOver'
  | 'won'
>;

/** Saved scalar fields with defaults for anything missing. */
export function restoredFields(data: Partial<WordDropSaved>): Restored {
  return { ...pieceFields(data), ...progressFields(data), ...endFields(data) };
}

const pieceFields = (
  data: Partial<WordDropSaved>,
): Pick<Restored, 'activePiece' | 'holdLetter' | 'canHold' | 'hints'> => ({
  activePiece: data.activePiece ?? null,
  holdLetter: data.holdLetter ?? null,
  canHold: data.canHold ?? true,
  hints: data.hints ?? CONFIG.hintsStart,
});

const progressFields = (
  data: Partial<WordDropSaved>,
): Pick<Restored, 'score' | 'wordsCleared' | 'bestWord' | 'level' | 'startLevel'> => ({
  score: data.score ?? 0,
  wordsCleared: data.wordsCleared ?? 0,
  bestWord: data.bestWord ?? '',
  level: data.level ?? 1,
  startLevel: data.startLevel ?? 1,
});

const endFields = (
  data: Partial<WordDropSaved>,
): Pick<Restored, 'timeLeftMs' | 'gameOver' | 'won'> => ({
  timeLeftMs: data.timeLeftMs ?? CONFIG.blitzDurationMs,
  gameOver: data.gameOver ?? false,
  won: data.won ?? false,
});

/** Everything needed to resume a run, as plain data. */
export function snapshotOf(state: GameState): WordDropSaved {
  return {
    grid: state.grid,
    activePiece: state.activePiece,
    queue: state.queue.serialize(),
    holdLetter: state.holdLetter,
    canHold: state.canHold,
    hints: state.hints,
    score: state.score,
    wordsCleared: state.wordsCleared,
    bestWord: state.bestWord,
    level: state.level,
    startLevel: state.startLevel,
    timeLeftMs: state.timeLeftMs,
    gameOver: state.gameOver,
    won: state.won,
    mode: state.mode,
  };
}
