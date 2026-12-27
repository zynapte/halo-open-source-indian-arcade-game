export interface Pos {
  x: number;
  y: number;
}

/** What the player does this raid: raid (run in and touch) or defend (send tacklers). */
export type Role = 'raid' | 'defend';
export type Side = 'you' | 'cpu';
export type DefenderMode = 'hold' | 'charge' | 'recover';

export interface Defender {
  id: number;
  home: Pos;
  x: number;
  y: number;
  out: boolean;
  grip: number;
  mode: DefenderMode;
  /** Charge/recover time left, or time spent holding. */
  ms: number;
}

export interface Raider extends Pos {
  vx: number;
  vy: number;
  staggerMs: number;
}

export type Phase = 'raid' | 'between' | 'over';
export type RaidResult = 'escaped' | 'safe' | 'tackled' | 'timeout';

export type Tally = Record<Side, number>;

export interface RaidLog {
  role: Role;
  result: RaidResult;
  touches: number;
  /** Points each side gained in this raid. */
  gained: Tally;
  allOut: boolean;
}

/** Brain of the CPU raider; only used while the player defends. */
export interface RaiderPlan {
  retreating: boolean;
  /** Touches the raider wants before heading home. */
  goal: number;
}

export interface GameState {
  mode: string;
  seed: string;
  raid: number;
  role: Role;
  phase: Phase;
  raider: Raider;
  defenders: Defender[];
  plan: RaiderPlan;
  entered: boolean;
  chantMs: number;
  touches: number;
  cooldownMs: number;
  held: boolean;
  points: Tally;
  /** Players of each team sitting out, waiting to be revived. */
  benched: Tally;
  log: RaidLog[];
  betweenMs: number;
}

/** Controls for one step: a movement vector (length up to 1) and defenders sent to charge. */
export interface Input {
  move: Pos | null;
  charge: number[];
}
