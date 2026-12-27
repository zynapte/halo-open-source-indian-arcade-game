export type Special = 'none' | 'h' | 'v' | 'wrap' | 'bomb';

/** `kind` is -1 for a colour bomb, which never matches by itself. */
export interface Candy {
  kind: number;
  special: Special;
}

/** Row-major, row 0 on top. `null` only exists while a clear is being animated. */
export type Board = (Candy | null)[];

export type Goal =
  | { type: 'score'; target: number }
  | { type: 'collect'; kind: number; target: number; got: number }
  | { type: 'jelly'; target: number; got: number };

export interface GameState {
  mode: string;
  seed: string;
  board: Board;
  score: number;
  /** Moves left, or null in timed mode. */
  movesLeft: number | null;
  /** Time left, or null in move-limited modes. */
  timeLeftMs: number | null;
  /** Count of refill batches so far; makes refills deterministic and resumable. */
  fills: number;
  bestCascade: number;
  cleared: number;
  /** Journey only: current level (0 in other modes), its goals and the jelly squares still to clear. */
  level: number;
  goals: Goal[];
  jelly: boolean[];
  /** How many different sweets are in play (4 to 6). */
  kinds: number;
  /** Points earned since this level began. */
  levelScore: number;
}

export interface FireEvent {
  at: number;
  special: Special;
}

export interface ClearResult {
  cleared: number[];
  created: Map<number, Candy>;
  points: number;
  fired: number;
  /** Which special sweets went off, and where. */
  fires: FireEvent[];
}
