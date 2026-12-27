import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Cell {
  x: number;
  y: number;
}

export interface Bonus extends Cell {
  msLeft: number;
}

export interface GameState {
  mode: string;
  seed: string;
  cols: number;
  rows: number;
  /** Head first. */
  snake: Cell[];
  dir: Dir;
  queue: Dir[];
  food: Cell;
  bonus: Bonus | null;
  eaten: number;
  score: number;
  alive: boolean;
  deathReason: 'wall' | 'self' | null;
}

export type GameEvent =
  | { type: 'eat'; at: Cell; points: number }
  | { type: 'bonus'; at: Cell; points: number }
  | { type: 'bonusSpawn'; at: Cell }
  | { type: 'bonusExpire' }
  | { type: 'die'; reason: 'wall' | 'self' };

export const DELTA: Record<Dir, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;

/** Random free cell, from a stream keyed by the seed and how much has been eaten (so runs resume exactly). */
export function pickFree(
  state: Pick<GameState, 'cols' | 'rows' | 'seed' | 'eaten'>,
  taken: Cell[],
  salt: string,
  rng: (s: string) => Rng,
): Cell {
  const free: Cell[] = [];
  for (let y = 0; y < state.rows; y += 1) {
    for (let x = 0; x < state.cols; x += 1) {
      if (!taken.some((t) => t.x === x && t.y === y)) free.push({ x, y });
    }
  }
  const r = rng(`${state.seed}:${salt}:${state.eaten}`);
  return free[r.int(0, Math.max(0, free.length - 1))] ?? { x: 0, y: 0 };
}

export function createGame(
  mode: string,
  seed: string,
  dims: { cols: number; rows: number },
  rng: (s: string) => Rng,
): GameState {
  const { cols, rows } = dims;
  const midY = Math.floor(rows / 2);
  const snake = Array.from({ length: CONFIG.startLength }, (_, i) => ({
    x: Math.floor(cols / 3) - i,
    y: midY,
  }));
  const base = {
    mode,
    seed,
    cols,
    rows,
    snake,
    dir: 'right' as Dir,
    queue: [],
    bonus: null,
    eaten: 0,
    score: 0,
    alive: true,
    deathReason: null,
  };
  const food = pickFree(base, snake, 'food', rng);
  return { ...base, food };
}

/** Queue a turn. Ignores repeats, reversals and anything beyond the queue limit. */
export function turn(state: GameState, dir: Dir): GameState {
  if (!state.alive) return state;
  const last = state.queue.at(-1) ?? state.dir;
  if (dir === last || dir === OPPOSITE[last] || state.queue.length >= CONFIG.maxQueue) return state;
  return { ...state, queue: [...state.queue, dir] };
}

/** Milliseconds per step: speeds up with every food eaten. */
export function stepMsFor(state: Pick<GameState, 'mode' | 'eaten'>): number {
  const rate =
    state.mode === 'portal'
      ? CONFIG.speedUpPerFoodMs * CONFIG.portalSpeedUp
      : CONFIG.speedUpPerFoodMs;
  return Math.max(CONFIG.minStepMs, CONFIG.startStepMs - state.eaten * rate);
}

function nextHead(state: GameState, dir: Dir): Cell | null {
  const head = state.snake[0] as Cell;
  const d = DELTA[dir];
  let x = head.x + d.x;
  let y = head.y + d.y;
  if (state.mode === 'portal') {
    x = (x + state.cols) % state.cols;
    y = (y + state.rows) % state.rows;
  } else if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return null;
  return { x, y };
}

/** Advance the bonus timer; returns the state and an expiry event if it ran out. */
export function tickBonus(
  state: GameState,
  dtMs: number,
): { state: GameState; events: GameEvent[] } {
  if (!state.bonus || !state.alive) return { state, events: [] };
  const msLeft = state.bonus.msLeft - dtMs;
  if (msLeft <= 0) return { state: { ...state, bonus: null }, events: [{ type: 'bonusExpire' }] };
  return { state: { ...state, bonus: { ...state.bonus, msLeft } }, events: [] };
}

/** One move. Returns the new state and what happened. */
export function step(
  state: GameState,
  rng: (s: string) => Rng,
): { state: GameState; events: GameEvent[] } {
  if (!state.alive) return { state, events: [] };
  const dir = state.queue[0] ?? state.dir;
  const queue = state.queue.slice(1);
  const head = nextHead(state, dir);
  if (!head) return die(state, dir, queue, 'wall');
  const eatsFood = same(head, state.food);
  const eatsBonus = !!state.bonus && same(head, state.bonus);
  const body = eatsFood ? state.snake : state.snake.slice(0, -1);
  if (body.some((c) => same(c, head))) return die(state, dir, queue, 'self');
  const snake = [head, ...(eatsFood ? state.snake : state.snake.slice(0, -1))];
  let next: GameState = { ...state, snake, dir, queue };
  const events: GameEvent[] = [];
  if (eatsBonus) {
    next = { ...next, bonus: null, score: next.score + CONFIG.bonusPoints };
    events.push({ type: 'bonus', at: head, points: CONFIG.bonusPoints });
  }
  if (eatsFood) {
    const out = afterFood(next, head, rng);
    next = out.state;
    events.push(...out.events);
  }
  return { state: next, events };
}

function afterFood(
  state: GameState,
  at: Cell,
  rng: (s: string) => Rng,
): { state: GameState; events: GameEvent[] } {
  const eaten = state.eaten + 1;
  const events: GameEvent[] = [{ type: 'eat', at, points: CONFIG.foodPoints }];
  let next: GameState = { ...state, eaten, score: state.score + CONFIG.foodPoints };
  const taken = [...next.snake, ...(next.bonus ? [next.bonus] : [])];
  next = { ...next, food: pickFree(next, taken, 'food', rng) };
  if (eaten % CONFIG.bonusEvery === 0 && !next.bonus) {
    const spot = pickFree(next, [...next.snake, next.food], 'bonus', rng);
    next = { ...next, bonus: { ...spot, msLeft: CONFIG.bonusMs } };
    events.push({ type: 'bonusSpawn', at: spot });
  }
  return { state: next, events };
}

function die(
  state: GameState,
  dir: Dir,
  queue: Dir[],
  reason: 'wall' | 'self',
): { state: GameState; events: GameEvent[] } {
  return {
    state: { ...state, dir, queue, alive: false, deathReason: reason },
    events: [{ type: 'die', reason }],
  };
}
