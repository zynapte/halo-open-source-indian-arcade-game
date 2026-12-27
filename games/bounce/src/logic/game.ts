import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { generateChunk, newWorld, seedWorld } from './generate';
import type { Ball, Platform, World } from './types';

export interface GameState {
  mode: string;
  seed: string;
  ball: Ball;
  world: World;
  /** World y at the bottom of the screen; only ever rises. */
  camY: number;
  maxY: number;
  coinsTaken: number;
  score: number;
  time: number;
  alive: boolean;
  bounces: number;
}

export type GameEvent =
  | { type: 'bounce'; x: number; y: number; kind: Platform['kind'] }
  | { type: 'break'; x: number; y: number }
  | { type: 'coin'; x: number; y: number }
  | { type: 'die'; x: number; y: number };

export interface StepInput {
  /** World x the ball should steer toward, or null to keep drifting straight. */
  targetX: number | null;
  dtMs: number;
  /** World units visible on screen, so the camera and level generation know how far to look. */
  viewH: number;
}

const R = CONFIG.radius;
const W = CONFIG.width;

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  const world = newWorld();
  seedWorld(world);
  generateChunk(world, rng);
  generateChunk(world, rng);
  return {
    mode,
    seed,
    ball: { x: W / 2, y: R, vx: 0, vy: CONFIG.bounce, squash: 0 },
    world,
    camY: 0,
    maxY: 0,
    coinsTaken: 0,
    score: 0,
    time: 0,
    alive: true,
    bounces: 0,
  };
}

/** Platform x at time `t`: moving ones slide back and forth. */
export function platformX(p: Platform, t: number): number {
  if (p.kind !== 'moving') return p.x;
  const x = p.baseX + Math.sin(t * p.speed + p.phase) * p.range;
  return Math.max(p.w / 2, Math.min(W - p.w / 2, x));
}

/** Shortest signed horizontal distance on the wrapping screen. */
export function wrapDelta(from: number, to: number): number {
  let d = to - from;
  if (d > W / 2) d -= W;
  if (d < -W / 2) d += W;
  return d;
}

function steer(ball: Ball, input: StepInput, dt: number): void {
  const dx = input.targetX === null ? 0 : wrapDelta(ball.x, input.targetX);
  ball.vx = Math.max(-CONFIG.maxVx, Math.min(CONFIG.maxVx, dx * CONFIG.follow));
  ball.x = (ball.x + ball.vx * dt + W) % W;
}

function land(state: GameState, p: Platform, out: GameEvent[]): void {
  const { ball } = state;
  ball.y = p.y + R;
  ball.vy = p.kind === 'spring' ? CONFIG.spring : CONFIG.bounce;
  ball.squash = 1;
  state.bounces += 1;
  out.push({ type: 'bounce', x: ball.x, y: p.y, kind: p.kind });
  if (p.kind === 'breakable') {
    p.broken = true;
    out.push({ type: 'break', x: platformX(p, state.time), y: p.y });
  }
}

function collidePlatforms(state: GameState, prevY: number, out: GameEvent[]): void {
  const { ball } = state;
  if (ball.vy >= 0) return;
  for (const p of state.world.platforms) {
    if (p.broken) continue;
    const reach = p.w / 2 + R * 0.6;
    const crossed = prevY - R >= p.y - 0.01 && ball.y - R <= p.y;
    if (crossed && Math.abs(wrapDelta(platformX(p, state.time), ball.x)) <= reach) {
      land(state, p, out);
      return;
    }
  }
}

function collectAndHit(state: GameState, out: GameEvent[]): void {
  const { ball } = state;
  for (const c of state.world.coins) {
    if (!c.taken && Math.hypot(wrapDelta(c.x, ball.x), c.y - ball.y) < R + CONFIG.coinRadius) {
      c.taken = true;
      state.coinsTaken += 1;
      out.push({ type: 'coin', x: c.x, y: c.y });
    }
  }
  for (const h of state.world.hazards) {
    const hx = h.baseX + Math.sin(state.time * h.speed + h.phase) * h.range;
    if (Math.hypot(wrapDelta(hx, ball.x), h.y - ball.y) < R * 0.85 + CONFIG.hazardRadius)
      state.alive = false;
  }
}

function followCamera(state: GameState, viewH: number): void {
  state.camY = Math.max(state.camY, state.ball.y - viewH * CONFIG.camLead);
  state.maxY = Math.max(state.maxY, state.ball.y - R);
  state.score = Math.floor(state.maxY) + state.coinsTaken * CONFIG.coinPoints;
}

function tidyWorld(state: GameState, viewH: number, rng: Rng): void {
  const { world } = state;
  while (world.topY < state.camY + viewH + CONFIG.chunk * 0.6) generateChunk(world, rng);
  const floor = state.camY - 30;
  world.platforms = world.platforms.filter((p) => p.y > floor);
  world.coins = world.coins.filter((c) => c.y > floor && !c.taken);
  world.hazards = world.hazards.filter((h) => h.y > floor);
}

/** Run physics for `dtMs`. Mutates `state` and returns what happened, for sound and effects. */
export function advance(state: GameState, input: StepInput, rng: Rng): GameEvent[] {
  const out: GameEvent[] = [];
  let budget = input.dtMs;
  while (budget > 0 && state.alive) {
    const dt = Math.min(CONFIG.stepMs, budget) / 1000;
    budget -= CONFIG.stepMs;
    const { ball } = state;
    const prevY = ball.y;
    state.time += dt;
    ball.vy -= CONFIG.gravity * dt;
    ball.y += ball.vy * dt;
    ball.squash = Math.max(0, ball.squash - dt * 6);
    steer(ball, input, dt);
    collidePlatforms(state, prevY, out);
    collectAndHit(state, out);
    followCamera(state, input.viewH);
    if (ball.y + R < state.camY - CONFIG.fallMargin) state.alive = false;
  }
  tidyWorld(state, input.viewH, rng);
  if (!state.alive) out.push({ type: 'die', x: state.ball.x, y: state.ball.y });
  return out;
}
