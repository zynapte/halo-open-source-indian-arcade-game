import type { LivesMode } from '@halo/game-sdk';
import {
  createRng,
  createRun,
  difficultyOf,
  evaluate,
  nextRun,
  solveRun,
  spendHint,
  tickRun,
  wrongRun,
  type RunEvent,
  type RunState,
} from '@halo/game-utils';
import { RUN } from '../config';
import { generate, type Puzzle } from './generate';

export interface Tile {
  id: number;
  value: number;
}

export interface GameState {
  run: RunState;
  puzzle: Puzzle;
  tiles: Tile[];
  /** The tile id in each blank, in order (null while empty). */
  fills: (number | null)[];
  /** The blank that the next tile goes into. */
  selected: number;
}

export type GameEvent = RunEvent | { type: 'place' | 'remove' | 'select' | 'hint' };

export interface Step {
  state: GameState;
  events: GameEvent[];
}

const noop = (state: GameState): Step => ({ state, events: [] });

export function stateFor(run: RunState, fills?: (number | null)[]): GameState {
  const puzzle = generate(
    difficultyOf(run.mode, run.level),
    createRng(`${run.seed}:cross:${run.level}`),
  );
  return {
    run,
    puzzle,
    tiles: puzzle.tiles.map((value, id) => ({ id, value })),
    fills: fills ?? puzzle.solution.map(() => null),
    selected: 0,
  };
}

export const createGame = (
  mode: string,
  seed: string,
  livesMode: LivesMode = 'standard',
): GameState => stateFor(createRun(mode, seed, RUN, livesMode));

export const inTray = (s: GameState, id: number): boolean => !s.fills.includes(id);

const isFull = (s: GameState): boolean => s.fills.every((f) => f !== null);

/** The number in a cell: fixed, or the tile placed there (null while the blank is empty). */
export function valueAt(s: GameState, cell: number): number | null {
  const c = s.puzzle.cells[cell];
  if (!c) return null;
  if (c.blank < 0) return c.value;
  return s.tiles.find((t) => t.id === s.fills[c.blank])?.value ?? null;
}

/** Does this equation hold with what is on the board? Null while it still has an empty blank. */
export function equationHolds(s: GameState, index: number): boolean | null {
  const e = s.puzzle.equations[index];
  if (!e) return null;
  const nums = e.nums.map((i) => valueAt(s, i));
  const result = valueAt(s, e.result);
  if (result === null || nums.some((n) => n === null)) return null;
  const ops = e.ops.map((i) => s.puzzle.cells[i]?.op ?? '+');
  return evaluate(nums as number[], ops) === result;
}

export const isCorrect = (s: GameState): boolean =>
  isFull(s) && s.puzzle.equations.every((_, i) => equationHolds(s, i) === true);

const nextEmpty = (fills: (number | null)[], from: number): number => {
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

/** Put a tile from the tray into the selected blank (or the next empty one); checks the grid when it is full. */
export function place(s: GameState, tileId: number): Step {
  if (s.run.phase !== 'playing' || !s.tiles.some((t) => t.id === tileId) || !inTray(s, tileId))
    return noop(s);
  const blank = s.fills[s.selected] === null ? s.selected : nextEmpty(s.fills, s.selected);
  if (s.fills[blank] !== null) return noop(s);
  const fills = s.fills.map((f, i) => (i === blank ? tileId : f));
  const next: GameState = { ...s, fills, selected: nextEmpty(fills, blank) };
  const out = judge(next);
  return { state: out.state, events: [{ type: 'place' }, ...out.events] };
}

/** Tap a blank: a filled one gives its tile back (and is selected again), an empty one becomes the selected blank. */
export function tapBlank(s: GameState, blank: number): Step {
  if (s.run.phase !== 'playing' || blank < 0 || blank >= s.fills.length) return noop(s);
  if (s.fills[blank] === null)
    return { state: { ...s, selected: blank }, events: [{ type: 'select' }] };
  const fills = s.fills.map((f, i) => (i === blank ? null : f));
  return { state: { ...s, fills, selected: blank }, events: [{ type: 'remove' }] };
}

/** Return every wrong tile and put the right one in the first blank that is not right yet. */
export function useHint(s: GameState): Step {
  const run = spendHint(s.run);
  if (!run) return noop(s);
  const valueOf = (id: number | null): number | undefined =>
    s.tiles.find((t) => t.id === id)?.value;
  const kept = s.fills.map((f, i) => (valueOf(f) === s.puzzle.solution[i] ? f : null));
  const blank = kept.findIndex((f) => f === null);
  const tile = s.tiles.find((t) => t.value === s.puzzle.solution[blank] && !kept.includes(t.id));
  if (blank < 0 || !tile) return noop(s);
  const fills = kept.map((f, i) => (i === blank ? tile.id : f));
  const next: GameState = { ...s, run, fills, selected: nextEmpty(fills, blank) };
  const out = judge(next);
  return { state: out.state, events: [{ type: 'hint' }, ...out.events] };
}

export function tick(s: GameState, dtMs: number): Step {
  const run = tickRun(s.run, dtMs);
  const ended = run.phase === 'over' && s.run.phase !== 'over';
  return { state: { ...s, run }, events: ended ? [{ type: 'over', reason: 'time' }] : [] };
}

/** After a solve: the next grid, or the end of the Daily set. */
export function advance(s: GameState): Step {
  if (s.run.phase !== 'solved') return noop(s);
  const run = nextRun(s.run, RUN);
  if (run.phase === 'over')
    return { state: { ...s, run }, events: [{ type: 'over', reason: 'done' }] };
  return { state: stateFor(run), events: [] };
}

/** A new run dealt at `level`. */
export const atLevel = (s: GameState, level: number): GameState => stateFor({ ...s.run, level });
