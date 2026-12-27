import type { Rng } from '@halo/game-sdk';
import { CONFIG, shooterHome } from '../config';
import {
  isMoving,
  launchVelocity,
  outsideRing,
  stepMarbles,
  type Hit,
  type Marble,
} from './physics';

export type Phase = 'aim' | 'rolling' | 'cleared' | 'over';

export interface GameState {
  mode: string;
  seed: string;
  level: number;
  marbles: Marble[];
  shotsLeft: number;
  score: number;
  totalOut: number;
  bestShot: number;
  phase: Phase;
  /** Targets knocked out during the current shot. */
  shotOuts: number;
  rollMs: number;
  nextId: number;
}

export const targetsFor = (level: number): number =>
  Math.min(CONFIG.maxTargets, CONFIG.startTargets + level - 1);
export const shotsFor = (level: number): number =>
  Math.max(3, Math.ceil(targetsFor(level) * 0.8) + CONFIG.shotsExtra + 1);

/** Scatter `count` targets inside the ring without overlapping, from the level's own random fork. */
export function layoutTargets(rng: Rng, count: number): Marble[] {
  const { ring, marbleRadius } = CONFIG;
  const limit = ring.radius - marbleRadius * 1.6;
  const marbles: Marble[] = [];
  for (let attempts = 0; marbles.length < count && attempts < 2000; attempts++) {
    const angle = rng.next() * Math.PI * 2;
    const dist = Math.sqrt(rng.next()) * limit;
    const x = ring.x + Math.cos(angle) * dist;
    const y = ring.y + Math.sin(angle) * dist;
    if (marbles.every((m) => Math.hypot(m.x - x, m.y - y) >= marbleRadius * 2.15)) {
      marbles.push({ id: marbles.length + 1, x, y, vx: 0, vy: 0, kind: 'target' });
    }
  }
  return marbles;
}

function levelState(
  base: Pick<GameState, 'mode' | 'seed' | 'score' | 'totalOut' | 'bestShot'>,
  level: number,
  rng: Rng,
): GameState {
  const marbles = layoutTargets(rng.fork(`level-${level}`), targetsFor(level));
  return {
    ...base,
    level,
    marbles,
    shotsLeft: shotsFor(level),
    phase: 'aim',
    shotOuts: 0,
    rollMs: 0,
    nextId: marbles.length + 1,
  };
}

export function createGame(mode: string, seed: string, rng: Rng, level = 1): GameState {
  return levelState({ mode, seed, score: 0, totalOut: 0, bestShot: 0 }, level, rng);
}

/** Fire the shooter. `pull` is the vector from the shooter to the finger, in world units. */
export function shoot(state: GameState, pull: { x: number; y: number }): GameState {
  if (state.phase !== 'aim' || state.shotsLeft <= 0) return state;
  const launch = launchVelocity(pull.x, pull.y);
  if (!launch) return state;
  const shooterStart = shooterHome();
  const shooter: Marble = {
    id: state.nextId,
    x: shooterStart.x,
    y: shooterStart.y,
    vx: launch.vx,
    vy: launch.vy,
    kind: 'shooter',
  };
  return {
    ...state,
    marbles: [...state.marbles.map((m) => ({ ...m })), shooter],
    shotsLeft: state.shotsLeft - 1,
    phase: 'rolling',
    shotOuts: 0,
    rollMs: 0,
    nextId: state.nextId + 1,
  };
}

/** Points for a shot that knocked out `k` marbles: every extra marble is worth more (k, then k+1, ...). */
export const shotPoints = (level: number, k: number): number =>
  CONFIG.pointsPerOut * level * ((k * (k + 1)) / 2);

function finishShot(state: GameState, marbles: Marble[]): GameState {
  const points = shotPoints(state.level, state.shotOuts);
  const targets = marbles.filter((m) => m.kind === 'target');
  const base = {
    ...state,
    marbles: targets,
    score: state.score + points,
    totalOut: state.totalOut + state.shotOuts,
    bestShot: Math.max(state.bestShot, state.shotOuts),
    rollMs: 0,
  };
  if (targets.length === 0)
    return {
      ...base,
      phase: 'cleared',
      score: base.score + state.shotsLeft * CONFIG.clearBonusPerShot,
    };
  if (state.shotsLeft <= 0) return { ...base, phase: 'over' };
  return { ...base, phase: 'aim' };
}

export interface Advance {
  state: GameState;
  /** Targets that left the ring during this call (for effects). */
  outs: Marble[];
  /** Collisions and wall bumps during this call (for effects). */
  hits: Hit[];
}

/** Run the physics for `dtMs`; ends the shot once everything has stopped (or the cap is hit). */
export function advance(state: GameState, dtMs: number): Advance {
  if (state.phase !== 'rolling') return { state, outs: [], hits: [] };
  const marbles = state.marbles.map((m) => ({ ...m }));
  const outs: Marble[] = [];
  const hits: Hit[] = [];
  let budget = dtMs;
  const step = CONFIG.stepMs;
  while (budget > 0) {
    stepMarbles(marbles, Math.min(step, budget) / 1000, hits);
    budget -= step;
    for (let i = marbles.length - 1; i >= 0; i--) {
      const m = marbles[i] as Marble;
      if (m.kind === 'target' && outsideRing(m)) {
        outs.push(m);
        marbles.splice(i, 1);
      }
    }
  }
  const next: GameState = {
    ...state,
    marbles,
    shotOuts: state.shotOuts + outs.length,
    rollMs: state.rollMs + dtMs,
  };
  const settled = !isMoving(marbles) || next.rollMs >= CONFIG.maxRollMs;
  return { state: settled ? finishShot(next, marbles) : next, outs, hits };
}

/** Move on after a cleared level. */
export function nextLevel(state: GameState, rng: Rng): GameState {
  if (state.phase !== 'cleared') return state;
  return levelState(state, state.level + 1, rng);
}
