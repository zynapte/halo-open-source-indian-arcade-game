import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { createBoard } from './board';
import { levelBonus, levelWon } from './goals';
import { levelSpec } from './levels';
import type { GameState } from './types';

const EMPTY_JELLY = (): boolean[] => new Array<boolean>(CONFIG.cols * CONFIG.rows).fill(false);

/** Board, moves, goals and jelly for journey level `level`. Keeps the run's score. */
export function startLevel(base: GameState, level: number, rng: Rng): GameState {
  const spec = levelSpec(level, rng.fork(`goals-${level}`));
  const jelly = EMPTY_JELLY();
  spec.jelly.forEach((i) => (jelly[i] = true));
  return {
    ...base,
    level: spec.level,
    kinds: spec.kinds,
    board: createBoard(rng.fork(`level-${spec.level}`), spec.kinds),
    movesLeft: spec.moves,
    goals: spec.goals,
    jelly,
    levelScore: 0,
    fills: 0,
  };
}

export function createState(mode: string, seed: string, rng: Rng): GameState {
  const timed = mode === 'timed';
  const base: GameState = {
    mode,
    seed,
    board: createBoard(rng, CONFIG.kinds),
    score: 0,
    movesLeft: timed ? null : mode === 'daily' ? CONFIG.dailyMoves : CONFIG.classicMoves,
    timeLeftMs: timed ? CONFIG.timedMs : null,
    fills: 0,
    bestCascade: 0,
    cleared: 0,
    level: 0,
    goals: [],
    jelly: EMPTY_JELLY(),
    kinds: CONFIG.kinds,
    levelScore: 0,
  };
  return mode === 'journey' ? startLevel(base, 1, rng) : base;
}

/** Each refill batch gets its own seeded stream, so a resumed run deals the same sweets. */
export const refillSeed = (state: GameState): string =>
  `${state.seed}:l${state.level}:fill:${state.fills}`;

export function spendMove(state: GameState): GameState {
  if (state.movesLeft === null) return state;
  return { ...state, movesLeft: Math.max(0, state.movesLeft - 1) };
}

export function tickTime(state: GameState, dtMs: number): GameState {
  if (state.timeLeftMs === null) return state;
  return { ...state, timeLeftMs: Math.max(0, state.timeLeftMs - dtMs) };
}

/** The run is over: out of time, or out of moves without winning the level. */
export function isOver(state: GameState): boolean {
  if (state.timeLeftMs === 0) return true;
  return state.movesLeft === 0 && !levelWon(state);
}

/** Cash in the finished level and set up the next one. */
export function advanceLevel(state: GameState, rng: Rng): { state: GameState; bonus: number } {
  const bonus = levelBonus(state);
  const scored = { ...state, score: state.score + bonus };
  return { state: startLevel(scored, state.level + 1, rng), bonus };
}
