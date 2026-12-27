import type { Grid } from '@halo/game-utils';

export interface Orb {
  id: number;
  value: number;
}

export type Board = Grid<Orb>;

export interface Pos {
  x: number;
  y: number;
}

/** One ring of the cascade: every orb that popped at the same step. */
export interface Wave {
  /** 1 for the tapped orb, then +1 for every link in the chain. */
  multiplier: number;
  pops: { orb: Orb; pos: Pos; points: number }[];
}

export interface Fall {
  id: number;
  x: number;
  fromY: number;
  toY: number;
}

export interface ChainResult {
  waves: Wave[];
  /** Board after the pops and after the orbs fell. */
  board: Board;
  falls: Fall[];
  points: number;
  popped: number;
}

export type Status = 'playing' | 'levelClear' | 'over';

export interface RunState {
  level: number;
  board: Board;
  /** Sum the level asks two orbs to add up to for a link. */
  target: number;
  tapsLeft: number;
  /** Points scored this level. */
  levelScore: number;
  /** Points needed this level to move on. */
  goal: number;
  /** Score of the best plan the solver found: the 3-star mark. */
  par: number;
  /** A hint was used this level, so the third star is out of reach. */
  hintUsed: boolean;
  /** Stars earned when the level is cleared (0 until then). */
  stars: number;
  score: number;
  bestChain: number;
  status: Status;
  seed: string;
}
