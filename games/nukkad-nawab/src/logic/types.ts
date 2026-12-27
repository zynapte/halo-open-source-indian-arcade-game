export interface OrderLine {
  /** Index into ITEMS. */
  item: number;
  qty: number;
}

export interface Customer {
  order: OrderLine[];
  total: number;
  paid: number;
  change: number;
  patience: number;
  maxPatience: number;
  /** Wrong taps while serving: a perfect service earns a bonus. */
  slips: number;
}

export type Phase = 'idle' | 'pick' | 'change';

export interface GameState {
  mode: string;
  time: number;
  level: number;
  /** Level the run began on; absent means 1. */
  startLevel?: number;
  served: number;
  /** Customers who have walked up, served or not. Numbers each one's rng fork. */
  arrivals: number;
  reputation: number;
  /** Reputation the shop starts with: the lives mode scales it (see `livesFor`). */
  maxReputation: number;
  score: number;
  phase: Phase;
  customer: Customer | null;
  /** Count of each ITEMS entry already in the bag. */
  bag: number[];
  /** Count of each DENOMS entry already on the tray. */
  tray: number[];
  /** Ms until the next customer walks up. */
  gap: number;
  alive: boolean;
  bestTip: number;
}

export type GameEvent =
  | { type: 'arrive' }
  | { type: 'bag'; ok: boolean }
  | { type: 'tray'; sum: number }
  | { type: 'wrongChange' }
  | { type: 'served'; sale: number; tip: number; exact: boolean }
  | { type: 'leave' }
  | { type: 'level'; level: number }
  | { type: 'over' };
