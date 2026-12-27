import { Grid } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Orb, RunState } from './types';

export interface SavedRun {
  version: 1;
  level: number;
  target: number;
  tapsLeft: number;
  levelScore: number;
  goal: number;
  par?: number;
  hintUsed?: boolean;
  score: number;
  bestChain: number;
  seed: string;
  /** Row-major cells, top row first; null for an empty cell. */
  orbs: (Orb | null)[];
}

export function serializeRun(state: RunState): SavedRun {
  const { board } = state;
  const orbs: (Orb | null)[] = [];
  for (let y = 0; y < board.height; y++)
    for (let x = 0; x < board.width; x++) orbs.push(board.get(x, y));
  const { level, target, tapsLeft, levelScore, goal, par, hintUsed, score, bestChain, seed } =
    state;
  return {
    version: 1,
    level,
    target,
    tapsLeft,
    levelScore,
    goal,
    par,
    hintUsed,
    score,
    bestChain,
    seed,
    orbs,
  };
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function isOrb(value: unknown): value is Orb {
  const orb = value as Orb | null;
  return (
    !!orb &&
    Number.isInteger(orb.id) &&
    Number.isInteger(orb.value) &&
    orb.value >= CONFIG.minValue &&
    orb.value <= CONFIG.maxValue
  );
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): RunState | null {
  if (!saved || saved.version !== 1 || typeof saved.seed !== 'string') return null;
  if (!Array.isArray(saved.orbs) || saved.orbs.length !== CONFIG.cols * CONFIG.rows) return null;
  const numbers = [
    saved.level,
    saved.target,
    saved.tapsLeft,
    saved.levelScore,
    saved.goal,
    saved.score,
    saved.bestChain,
  ];
  if (!numbers.every(isCount) || saved.tapsLeft > CONFIG.tapsPerLevel) return null;
  if (!saved.orbs.every((cell) => cell === null || isOrb(cell))) return null;
  const board = saved.orbs.reduce(
    (grid, cell, i) => (cell ? grid.set(i % CONFIG.cols, Math.floor(i / CONFIG.cols), cell) : grid),
    new Grid<Orb>(CONFIG.cols, CONFIG.rows),
  );
  const { level, target, tapsLeft, levelScore, goal, score, bestChain, seed } = saved;
  return {
    level,
    target,
    tapsLeft,
    levelScore,
    goal,
    par: isCount(saved.par) ? saved.par : goal,
    hintUsed: saved.hintUsed === true,
    stars: 0,
    score,
    bestChain,
    seed,
    board,
    status: 'playing',
  };
}
