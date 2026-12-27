export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
}

/** A tile that was absorbed into another during a move; the view slides it there then removes it. */
export interface Absorbed {
  id: number;
  row: number;
  col: number;
}

export interface SlideResult {
  tiles: Tile[];
  absorbed: Absorbed[];
  /** Ids of surviving tiles that doubled this move, with their new value. */
  merged: { id: number; value: number }[];
  gained: number;
  moved: boolean;
}

export type Status = 'playing' | 'won' | 'over';

export interface Snapshot {
  tiles: Tile[];
  score: number;
  moves: number;
  nextId: number;
}

export interface GameState extends Snapshot {
  size: number;
  status: Status;
  /** True once the player chose to continue past the winning tile. */
  keepPlaying: boolean;
  undosLeft: number;
  previous: Snapshot | null;
}

export interface MoveOutcome extends SlideResult {
  state: GameState;
  spawned: Tile | null;
}
