export type ItemKind = 'copper' | 'silver' | 'gold' | 'hammer';

export interface Item {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: ItemKind;
}

export interface GameState {
  mode: string;
  time: number;
  /** Centre x of the piggy bank (world units). */
  pigX: number;
  items: Item[];
  nextId: number;
  /** Ms until the next drop. */
  spawnIn: number;
  score: number;
  /** Coin value saved towards this level's goal. */
  savings: number;
  goal: number;
  level: number;
  lives: number;
  /** Lives this run started with (its lives mode decides). */
  maxLives: number;
  /** Coins caught in a row since the last miss or hammer. */
  streak: number;
  combo: number;
  coinsCaught: number;
  bestStreak: number;
  alive: boolean;
}

export type GameEvent =
  | {
      type: 'catch';
      kind: 'copper' | 'silver' | 'gold';
      x: number;
      y: number;
      points: number;
      combo: number;
    }
  | { type: 'miss'; x: number; y: number }
  | { type: 'crack'; x: number; y: number; lives: number }
  | { type: 'level'; level: number; bonus: number }
  | { type: 'over' };

export interface StepInput {
  /** Where the finger is (world x), or null to stand still. */
  targetX: number | null;
  dtMs: number;
  /** World y of the ground the piggy bank stands on. */
  groundY: number;
}
