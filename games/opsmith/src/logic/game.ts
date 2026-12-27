import type { LivesMode } from '@halo/game-sdk';
import {
  createRun,
  evaluate,
  nextRun,
  solveRun,
  spendHint,
  tickRun,
  wrongRun,
  createRng,
  difficultyOf,
  type Op,
  type RunEvent,
  type RunState,
} from '@halo/game-utils';
import { RUN } from '../config';
import { generate, type Puzzle } from './generate';

export interface GameState {
  run: RunState;
  puzzle: Puzzle;
  /** The sign placed in each gap (null while empty). */
  fills: (Op | null)[];
  /** The gap that the next sign goes into. */
  selected: number;
}

export type GameEvent = RunEvent | { type: 'place' | 'remove' | 'select' | 'hint' };

export interface Step {
  state: GameState;
  events: GameEvent[];
}

const noop = (state: GameState): Step => ({ state, events: [] });

export function puzzleFor(run: RunState): Puzzle {
  return generate(difficultyOf(run.mode, run.level), createRng(`${run.seed}:ops:${run.level}`));
}

export function stateFor(run: RunState, fills?: (Op | null)[]): GameState {
  const puzzle = puzzleFor(run);
  return { run, puzzle, fills: fills ?? puzzle.solution.map(() => null), selected: 0 };
}

export const createGame = (
  mode: string,
  seed: string,
  livesMode: LivesMode = 'standard',
): GameState => stateFor(createRun(mode, seed, RUN, livesMode));

export const used = (s: GameState, op: Op): number => s.fills.filter((f) => f === op).length;

/** How many more of this sign can be placed (Infinity when the puzzle has no limit). */
export function left(s: GameState, op: Op): number {
  return s.puzzle.pool ? (s.puzzle.pool[op] ?? 0) - used(s, op) : Infinity;
}

export const isFull = (s: GameState): boolean => s.fills.every((f) => f !== null);

export const isCorrect = (s: GameState): boolean =>
  isFull(s) && evaluate(s.puzzle.numbers, s.fills as Op[]) === s.puzzle.target;

const nextEmpty = (fills: (Op | null)[], from: number): number => {
  const order = [...fills.keys()].map((i) => (i + from) % fills.length);
  return order.find((i) => fills[i] === null) ?? from;
};

function judge(s: GameState): Step {
  if (!isFull(s)) return noop(s);
  if (isCorrect(s)) {
    const out = solveRun(s.run, RUN);
    return {
      state: { ...s, run: out.run },
      events: [{ type: 'solved', points: out.points, streak: out.streak }],
    };
  }
  const out = wrongRun(s.run, RUN);
  const events: GameEvent[] = [{ type: 'wrong' }];
  if (out.over) events.push({ type: 'over', reason: out.over });
  return { state: { ...s, run: out.run, fills: s.fills.map(() => null), selected: 0 }, events };
}

/** Put a sign in the selected gap (or the next empty one); checks the answer when every gap is filled. */
export function place(s: GameState, op: Op): Step {
  if (s.run.phase !== 'playing' || !s.puzzle.ops.includes(op) || left(s, op) <= 0) return noop(s);
  const gap = s.fills[s.selected] === null ? s.selected : nextEmpty(s.fills, s.selected);
  if (s.fills[gap] !== null) return noop(s);
  const fills = s.fills.map((f, i) => (i === gap ? op : f));
  const next: GameState = { ...s, fills, selected: nextEmpty(fills, gap) };
  const out = judge(next);
  return { state: out.state, events: [{ type: 'place' }, ...out.events] };
}

/** Tap a gap: a filled one empties (and is selected again), an empty one becomes the selected gap. */
export function tapGap(s: GameState, gap: number): Step {
  if (s.run.phase !== 'playing' || gap < 0 || gap >= s.fills.length) return noop(s);
  if (s.fills[gap] === null)
    return { state: { ...s, selected: gap }, events: [{ type: 'select' }] };
  const fills = s.fills.map((f, i) => (i === gap ? null : f));
  return { state: { ...s, fills, selected: gap }, events: [{ type: 'remove' }] };
}

/** Clear every wrong sign and put the right one in the first gap that is not right yet. */
export function useHint(s: GameState): Step {
  const run = spendHint(s.run);
  if (!run) return noop(s);
  const kept = s.fills.map((f, i) => (f === s.puzzle.solution[i] ? f : null));
  const gap = kept.findIndex((f) => f === null);
  if (gap < 0) return noop(s);
  const fills = kept.map((f, i) => (i === gap ? (s.puzzle.solution[i] ?? null) : f));
  const next: GameState = { ...s, run, fills, selected: nextEmpty(fills, gap) };
  const out = judge(next);
  return { state: out.state, events: [{ type: 'hint' }, ...out.events] };
}

export function tick(s: GameState, dtMs: number): Step {
  const run = tickRun(s.run, dtMs);
  const events: GameEvent[] =
    run.phase === 'over' && s.run.phase !== 'over' ? [{ type: 'over', reason: 'time' }] : [];
  return { state: { ...s, run }, events };
}

/** After a solve: the next puzzle, or the end of the Daily set. */
export function advance(s: GameState): Step {
  if (s.run.phase !== 'solved') return noop(s);
  const run = nextRun(s.run, RUN);
  if (run.phase === 'over')
    return { state: { ...s, run }, events: [{ type: 'over', reason: 'done' }] };
  return { state: stateFor(run), events: [] };
}

/** A new run dealt at `level`. */
export const atLevel = (s: GameState, level: number): GameState => stateFor({ ...s.run, level });
