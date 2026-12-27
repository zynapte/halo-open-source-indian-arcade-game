import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { resolveTap } from './chain';
import { generateLevel, starsFor } from './level';
import { bestPlan } from './solver';
import type { ChainResult, Pos, RunState } from './types';

export interface TapOutcome {
  state: RunState;
  chain: ChainResult | null;
  /** Bonus points added on top of the chain (board cleared). */
  bonus: number;
}

interface LevelCarry {
  level: number;
  score: number;
  seed: string;
  bestChain: number;
}

function stateForLevel(rng: Rng, carry: LevelCarry): RunState {
  const setup = generateLevel(rng, carry.level);
  return {
    ...carry,
    board: setup.board,
    target: setup.target,
    tapsLeft: CONFIG.tapsPerLevel,
    levelScore: 0,
    goal: setup.goal,
    par: setup.bestPlan,
    hintUsed: false,
    stars: 0,
    status: 'playing',
  };
}

export function startRun(rng: Rng, seed: string, level = 1): RunState {
  return stateForLevel(rng, { level, score: 0, seed, bestChain: 0 });
}

/** What the level is worth when it ends: finished by score goal or not. */
function settle(state: RunState): RunState {
  const boardEmpty = state.board.entries().length === 0;
  if (state.tapsLeft > 0 && !boardEmpty) return state;
  const stars = starsFor(state.levelScore, state.goal, state.par, state.hintUsed);
  return { ...state, stars, status: stars > 0 ? 'levelClear' : 'over' };
}

/** Tap an orb. Returns the same state (chain: null) when the cell is empty or the level is over. */
export function tap(state: RunState, pos: Pos): TapOutcome {
  const none: TapOutcome = { state, chain: null, bonus: 0 };
  if (state.status !== 'playing' || state.tapsLeft === 0) return none;
  const chain = resolveTap(state.board, pos, state.target);
  if (!chain) return none;
  const bonus =
    chain.board.entries().length === 0 ? CONFIG.clearBoardBonusPerLevel * state.level : 0;
  const gained = chain.points + bonus;
  const next: RunState = {
    ...state,
    board: chain.board,
    tapsLeft: state.tapsLeft - 1,
    levelScore: state.levelScore + gained,
    score: state.score + gained,
    bestChain: Math.max(state.bestChain, chain.popped),
  };
  return { state: settle(next), chain, bonus };
}

/** Bonus for taps the player did not need because the board was already empty. */
export function unusedTapBonus(state: RunState): number {
  return state.tapsLeft * CONFIG.unusedTapBonus * state.level;
}

/** Move from a cleared level to the next one (adds the unused-tap bonus). */
export function nextLevel(state: RunState, rng: Rng): RunState {
  if (state.status !== 'levelClear') return state;
  return stateForLevel(rng, {
    level: state.level + 1,
    score: state.score + unusedTapBonus(state),
    seed: state.seed,
    bestChain: state.bestChain,
  });
}

/** Reveal the best next tap. Marks the level as hinted (no 3 stars). Null when no hint is possible. */
export function useHint(state: RunState): { state: RunState; pos: Pos } | null {
  if (state.status !== 'playing' || state.tapsLeft === 0) return null;
  const [pos] = bestPlan(state.board, state.target, state.tapsLeft).taps;
  return pos ? { state: { ...state, hintUsed: true }, pos } : null;
}
