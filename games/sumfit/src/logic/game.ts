import type { LivesMode } from '@halo/game-sdk';
import { createRng, livesFor } from '@halo/game-utils';
import { CONFIG } from '../config';
import { evaluate } from './expression';
import { generate, type Puzzle } from './generate';

export interface Tile {
  id: number;
  value: number;
}

export type Phase = 'playing' | 'solved' | 'over';
export type OverReason = 'strikes' | 'time' | 'done';

export interface GameState {
  mode: string;
  seed: string;
  /** Puzzle number, from 1. */
  level: number;
  puzzle: Puzzle;
  tiles: Tile[];
  /** The tile id in each blank, in order (null while empty). */
  fills: (number | null)[];
  score: number;
  strikes: number;
  /** Mistakes a Classic run allows: `CONFIG.maxStrikes` scaled by the lives mode. */
  strikeLimit: number;
  streak: number;
  bestStreak: number;
  solved: number;
  hints: number;
  /** A hint was used on this puzzle: it scores half. */
  assisted: boolean;
  puzzleMs: number;
  timeLeftMs: number | null;
  phase: Phase;
  overReason: OverReason | null;
}

export type GameEvent =
  | { type: 'place' | 'remove' | 'hint' }
  | { type: 'solved'; points: number; streak: number }
  | { type: 'wrong' }
  | { type: 'over'; reason: OverReason };

export interface Step {
  state: GameState;
  events: GameEvent[];
}

/** Daily puzzles start a little harder so five of them make a proper set. */
export const difficultyOf = (mode: string, level: number): number =>
  mode === 'daily' ? level + 2 : level;

export function puzzleFor(mode: string, seed: string, level: number): Puzzle {
  return generate(difficultyOf(mode, level), createRng(`${seed}:puzzle:${level}`));
}

export const blankCount = (puzzle: Puzzle): number => puzzle.slots.filter((s) => s === null).length;

/** The state with puzzle number `level` dealt (deterministic per seed). */
export function withPuzzle(base: GameState, level: number): GameState {
  const puzzle = puzzleFor(base.mode, base.seed, level);
  return {
    ...base,
    level,
    puzzle,
    tiles: puzzle.tiles.map((value, id) => ({ id, value })),
    fills: Array<number | null>(blankCount(puzzle)).fill(null),
    assisted: false,
    puzzleMs: 0,
    phase: 'playing',
  };
}

export function createGame(
  mode: string,
  seed: string,
  livesMode: LivesMode = 'standard',
): GameState {
  const base: GameState = {
    mode,
    seed,
    level: 0,
    puzzle: { target: 0, ops: [], slots: [], solution: [], tiles: [] },
    tiles: [],
    fills: [],
    score: 0,
    strikes: 0,
    strikeLimit: livesFor(livesMode, CONFIG.maxStrikes),
    streak: 0,
    bestStreak: 0,
    solved: 0,
    hints: mode === 'blitz' ? CONFIG.hintsBlitz : CONFIG.hintsStart,
    assisted: false,
    puzzleMs: 0,
    timeLeftMs: mode === 'blitz' ? CONFIG.blitzMs : null,
    phase: 'playing',
    overReason: null,
  };
  return withPuzzle(base, 1);
}

/** Numbers for the whole expression with the placed tiles; null while a blank is still empty. */
export function filledValues(s: GameState): number[] | null {
  let blank = 0;
  const values: number[] = [];
  for (const slot of s.puzzle.slots) {
    if (slot !== null) values.push(slot);
    else {
      const id = s.fills[blank];
      blank += 1;
      const tile = s.tiles.find((t) => t.id === id);
      if (id === null || id === undefined || !tile) return null;
      values.push(tile.value);
    }
  }
  return values;
}

export const inTray = (s: GameState, id: number): boolean => !s.fills.includes(id);

export const firstEmpty = (s: GameState): number => s.fills.findIndex((f) => f === null);

export const isCorrect = (s: GameState): boolean => {
  const values = filledValues(s);
  return values !== null && evaluate(values, s.puzzle.ops) === s.puzzle.target;
};

/** A new run dealt at `level`. */
export const atLevel = (s: GameState, level: number): GameState => withPuzzle(s, level);
