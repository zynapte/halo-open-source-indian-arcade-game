import type { Grid } from '@halo/game-utils';

export interface Tile {
  id: number;
  value: number;
}

export type Board = Grid<Tile>;

export interface Pos {
  x: number;
  y: number;
}

export type OpKind = 'mul2' | 'div2' | 'add1';

/** What falls: a pair of numbered tiles, or a single operator that changes the tile it lands on. */
export type PieceSpec = { kind: 'pair'; a: number; b: number } | { kind: 'op'; op: OpKind };

/** Orientation of the second tile of a pair relative to the pivot: 0 right, 1 below, 2 left, 3 above. */
export type Orientation = 0 | 1 | 2 | 3;

export interface Piece {
  spec: PieceSpec;
  /** Pivot (the first tile) position; may sit above the board while spawning. */
  x: number;
  y: number;
  orientation: Orientation;
}

/** One animation beat of a resolution: the board right after it, and what changed. */
export interface Step {
  kind: 'place' | 'op' | 'fall' | 'merge' | 'cash';
  board: Board;
  /** Tiles that vanished; `into` is the surviving tile they merged into (null when cleared). */
  removed: { id: number; into: number | null }[];
  /** Tiles whose number changed. */
  changed: number[];
  chain: number;
  points: number;
}

export interface Resolution {
  board: Board;
  steps: Step[];
  points: number;
  chain: number;
  cashed: number;
  target: number;
  nextId: number;
}

export type Status = 'playing' | 'over';

export interface GameState {
  mode: string;
  seed: string;
  board: Board;
  piece: Piece;
  /** How many pieces have spawned so far; piece `n` comes from fork `piece-n`. */
  spawned: number;
  locked: number;
  score: number;
  level: number;
  /** Level the run began on; absent means 1. */
  startLevel?: number;
  target: number;
  cashed: number;
  bestChain: number;
  highest: number;
  gravityMs: number;
  lockMs: number;
  lockResets: number;
  elapsedMs: number;
  nextId: number;
  status: Status;
}

export interface LockResult {
  state: GameState;
  steps: Step[];
  points: number;
  chain: number;
  cashed: number;
  levelUp: boolean;
}
