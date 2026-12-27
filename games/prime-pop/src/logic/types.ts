export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
}

export type Status = 'playing' | 'over';
export type OverReason = 'overflow' | 'time';

export interface GameState {
  mode: string;
  seed: string;
  tiles: Tile[];
  /** Ids of the tiles the player has selected, in tap order. */
  selected: number[];
  score: number;
  combo: number;
  comboMs: number;
  bestCombo: number;
  highestPrime: number;
  primesPopped: number;
  spawnMs: number;
  timeLeftMs: number;
  elapsedMs: number;
  rowsSpawned: number;
  nextId: number;
  hints: number;
  /** Collection primes popped for the first time this run. */
  discovered: number[];
  /** The current selection came from a hint, so its pop scores less. */
  assisted: boolean;
  status: Status;
  overReason: OverReason | null;
}

export type PopKind = 'prime' | 'invalid' | 'empty';

export type PopEvent =
  | { type: 'levelUp'; level: number; bonus: number }
  | { type: 'newPrime'; prime: number; bonus: number }
  | { type: 'collection'; bonus: number }
  | { type: 'milestone'; combo: number; bonus: number }
  | { type: 'clear'; bonus: number };

export interface PopOutcome {
  state: GameState;
  kind: PopKind;
  sum: number;
  points: number;
  /** Extra points from level ups, collection, combo milestones and clearing the board. */
  bonus: number;
  events: PopEvent[];
  removed: Tile[];
}

export interface TickOutcome {
  state: GameState;
  rowPushed: boolean;
}
