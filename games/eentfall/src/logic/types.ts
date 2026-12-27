import type { TetrominoType } from '../config';
import type { SavedBag } from './bag';
import type { Grid } from './board';
import type { Piece } from './pieces';
import type { Spin } from './spin';

export interface LockResult {
  linesCleared: number;
  clearedRows: number[];
  points: number;
  label: string;
  spin: Spin;
  perfect: boolean;
  levelUp: boolean;
}

export interface EentfallSaved {
  startLevel: number;
  grid: Grid;
  piece: Piece;
  bag: SavedBag;
  hold: TetrominoType | null;
  canHold: boolean;
  score: number;
  lines: number;
  combo: number;
  backToBack: boolean;
  elapsedMs: number;
  pieces: number;
  mode: string;
}
