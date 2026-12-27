import type { Rng } from '@halo/game-sdk';
import { Grid } from '@halo/game-utils';
import { CONFIG } from '../config';
import { bestPlan } from './solver';
import type { Board, Orb } from './types';

export interface LevelSetup {
  board: Board;
  target: number;
  goal: number;
  /** Score of the best plan the solver found (the goal is a share of this). */
  bestPlan: number;
  nextId: number;
}

function randomValue(rng: Rng): number {
  if (rng.chance(CONFIG.oneChance)) return 1;
  return rng.int(CONFIG.minValue + 1, CONFIG.maxValue);
}

function randomBoard(rng: Rng, firstId: number): { board: Board; nextId: number } {
  let id = firstId;
  let board = new Grid<Orb>(CONFIG.cols, CONFIG.rows);
  for (let y = 0; y < CONFIG.rows; y++) {
    for (let x = 0; x < CONFIG.cols; x++)
      board = board.set(x, y, { id: id++, value: randomValue(rng) });
  }
  return { board, nextId: id };
}

export function goalRatio(level: number): number {
  return Math.min(
    CONFIG.goalRatioMax,
    CONFIG.goalRatioBase + CONFIG.goalRatioPerLevel * (level - 1),
  );
}

/** Round a goal to a tidy number, never below one round step. */
export function roundGoal(points: number): number {
  return Math.max(CONFIG.goalRound, Math.round(points / CONFIG.goalRound) * CONFIG.goalRound);
}

/**
 * Build level `level` from the run seed alone, so it never depends on how earlier levels were played.
 * Boards are re-rolled until a worthwhile cascade exists, then the goal is set from the best plan.
 */
export function generateLevel(rootRng: Rng, level: number): LevelSetup {
  let attempt = 0;
  let setup: LevelSetup | null = null;
  while (attempt < CONFIG.maxGenerateAttempts && !(setup && setup.bestPlan >= CONFIG.minBestPlan)) {
    const rng = rootRng.fork(`level-${level}-${attempt}`);
    const target = rng.int(CONFIG.targetMin, CONFIG.targetMax);
    const { board, nextId } = randomBoard(rng, 1);
    const plan = bestPlan(board, target, CONFIG.tapsPerLevel).points;
    setup = { board, target, bestPlan: plan, goal: roundGoal(plan * goalRatio(level)), nextId };
    attempt++;
  }
  return setup as LevelSetup;
}

/** 1 star for reaching the goal, 2 and 3 for getting close to the best plan (3 needs no hint). */
export function starsFor(levelScore: number, goal: number, par: number, hintUsed: boolean): number {
  if (levelScore < goal) return 0;
  if (!hintUsed && levelScore >= par * CONFIG.starShares.three) return 3;
  return levelScore >= par * CONFIG.starShares.two ? 2 : 1;
}
