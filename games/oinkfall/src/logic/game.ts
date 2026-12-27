import { clamp, curveAt } from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { GameEvent, GameState, Item, ItemKind, StepInput } from './types';

const step = (level: number): number => level - 1;

export const goalFor = (level: number): number =>
  curveAt({ base: CONFIG.goal.base, perStep: CONFIG.goal.perLevel }, step(level));

export const fallSpeed = (level: number): number =>
  curveAt(
    { base: CONFIG.fall.base, perStep: CONFIG.fall.perLevel, max: CONFIG.fall.max },
    step(level),
  );

export const spawnGap = (level: number): number =>
  curveAt(
    { base: CONFIG.spawn.base, perStep: -CONFIG.spawn.perLevel, min: CONFIG.spawn.min },
    step(level),
  );

export const hammerChance = (level: number): number =>
  curveAt(
    { base: CONFIG.hammer.base, perStep: CONFIG.hammer.perLevel, max: CONFIG.hammer.max },
    step(level),
  );

export const comboFor = (streak: number): number =>
  Math.min(CONFIG.maxCombo, 1 + Math.floor(streak / CONFIG.comboEvery));

/** `maxLives` is what the lives mode gives (see `livesFor`); a level-up refills one life up to it. */
export function createGame(mode: string, maxLives: number = CONFIG.lives): GameState {
  return {
    mode,
    time: 0,
    pigX: CONFIG.width / 2,
    items: [],
    nextId: 1,
    spawnIn: 500,
    score: 0,
    savings: 0,
    goal: goalFor(1),
    level: 1,
    lives: maxLives,
    maxLives,
    streak: 0,
    combo: 1,
    coinsCaught: 0,
    bestStreak: 0,
    alive: true,
  };
}

function pickKind(level: number, rng: Rng): ItemKind {
  if (rng.chance(hammerChance(level))) return 'hammer';
  const roll = rng.next();
  if (roll < CONFIG.gold) return 'gold';
  return roll < CONFIG.gold + CONFIG.silver ? 'silver' : 'copper';
}

/**
 * Drops one item at a random lane. Every drop has its own rng fork (keyed by its id), so a daily seed gives
 * everyone the same rain and a resumed run carries on exactly where it stopped.
 */
function spawn(state: GameState, rng: Rng): void {
  const margin = CONFIG.itemRadius + 2;
  const x = margin + rng.next() * (CONFIG.width - margin * 2);
  const kind = pickKind(state.level, rng);
  const wobble = 0.9 + rng.next() * 0.25;
  const item: Item = {
    id: state.nextId,
    x,
    y: -CONFIG.itemRadius,
    vy: fallSpeed(state.level) * wobble,
    kind,
  };
  state.nextId += 1;
  state.items.push(item);
}

function movePig(state: GameState, input: StepInput): void {
  if (input.targetX === null) return;
  const half = CONFIG.pig.w / 2;
  const target = clamp(input.targetX, half, CONFIG.width - half);
  const sec = input.dtMs / 1000;
  const want = (target - state.pigX) * CONFIG.pig.follow * sec;
  const cap = CONFIG.pig.maxSpeed * sec;
  state.pigX = clamp(state.pigX + clamp(want, -cap, cap), half, CONFIG.width - half);
}

const isCaught = (state: GameState, item: Item, groundY: number): boolean => {
  const r = CONFIG.itemRadius;
  const top = groundY - CONFIG.pig.h;
  const withinX = Math.abs(item.x - state.pigX) <= CONFIG.pig.w / 2 + r * 0.3;
  return withinX && item.y + r >= top && item.y <= groundY - CONFIG.pig.h * 0.3;
};

function levelUp(state: GameState, events: GameEvent[]): void {
  while (state.savings >= state.goal) {
    state.savings -= state.goal;
    state.level += 1;
    state.goal = goalFor(state.level);
    state.score += CONFIG.levelBonus;
    state.lives = Math.min(state.maxLives, state.lives + 1);
    events.push({ type: 'level', level: state.level, bonus: CONFIG.levelBonus });
  }
}

function catchCoin(
  state: GameState,
  item: Item,
  kind: 'copper' | 'silver' | 'gold',
  events: GameEvent[],
): void {
  const value = CONFIG.points[kind];
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.combo = comboFor(state.streak);
  const points = value * state.combo;
  state.score += points;
  state.savings += value;
  state.coinsCaught += 1;
  events.push({ type: 'catch', kind, x: item.x, y: item.y, points, combo: state.combo });
  levelUp(state, events);
}

function hitHammer(state: GameState, item: Item, events: GameEvent[]): void {
  state.lives -= 1;
  state.streak = 0;
  state.combo = 1;
  events.push({ type: 'crack', x: item.x, y: item.y, lives: state.lives });
  if (state.lives <= 0) {
    state.alive = false;
    events.push({ type: 'over' });
  }
}

function settle(state: GameState, item: Item, groundY: number, events: GameEvent[]): boolean {
  if (isCaught(state, item, groundY)) {
    if (item.kind === 'hammer') hitHammer(state, item, events);
    else catchCoin(state, item, item.kind, events);
    return true;
  }
  if (item.y + CONFIG.itemRadius < groundY) return false;
  if (item.kind !== 'hammer') {
    state.streak = 0;
    state.combo = 1;
    events.push({ type: 'miss', x: item.x, y: groundY });
  }
  return true;
}

/** Moves the bank and the rain forward by one frame and returns what happened. */
export function advance(state: GameState, input: StepInput, rng: Rng): GameEvent[] {
  const events: GameEvent[] = [];
  if (!state.alive) return events;
  const dtMs = Math.min(CONFIG.maxStep, input.dtMs);
  state.time += dtMs;
  movePig(state, { ...input, dtMs });
  state.spawnIn -= dtMs;
  while (state.spawnIn <= 0) {
    const drop = rng.fork(`drop-${state.nextId}`);
    spawn(state, drop);
    state.spawnIn +=
      spawnGap(state.level) * (1 - CONFIG.spawn.jitter / 2 + drop.next() * CONFIG.spawn.jitter);
  }
  const live: Item[] = [];
  for (const item of state.items) {
    item.y += (item.vy * dtMs) / 1000;
    if (!state.alive || !settle(state, item, input.groundY, events)) live.push(item);
  }
  state.items = live;
  return events;
}

/** A new run that begins at `level`: its bank target and fall speed. */
export const atLevel = (state: GameState, level: number): GameState => ({
  ...state,
  level,
  goal: goalFor(level),
});
