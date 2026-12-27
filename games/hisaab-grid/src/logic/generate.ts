import type { Rng } from '@halo/game-sdk';
import { evaluate, type Op } from '@halo/game-utils';

export type CellKind = 'void' | 'num' | 'op' | 'eq';

export interface Cell {
  kind: CellKind;
  /** The true number of a `num` cell. */
  value: number;
  op: Op | null;
  /** Position in the list of blanks when the player has to fill this number, else -1. */
  blank: number;
}

/** One row or column equation: `nums[0] ops[0] nums[1] ... = result`, all as cell indexes. */
export interface Equation {
  nums: number[];
  ops: number[];
  result: number;
}

/** A crossword of equations. Cell indexes are row * size + column. */
export interface Puzzle {
  size: number;
  cells: Cell[];
  equations: Equation[];
  /** Cell index of each blank, and the number that belongs there. */
  blankCells: number[];
  solution: number[];
  /** Everything in the tray: the missing numbers plus decoys, shuffled. */
  tiles: number[];
}

interface Params {
  /** Positions (row and column) of the numbers the equations cross on: 2 or 3 of them. */
  core: number[];
  ops: Op[];
  max: number;
  blanks: number;
  decoys: number;
}

const ATTEMPTS = 300;
const MAX_RESULT = 199;
const BIG_FROM = 4;

export function paramsFor(level: number): Params {
  const big = level >= BIG_FROM;
  const ops: Op[] = level < 2 ? ['+', '-'] : level < 6 ? ['+', '-', '*'] : ['+', '-', '*', '/'];
  return {
    core: big ? [0, 2, 4] : [0, 2],
    ops,
    max: Math.min(12, 5 + level),
    blanks: big
      ? Math.min(10, 4 + (level - BIG_FROM))
      : Math.min(4, 2 + Math.floor((level - 1) / 2)),
    decoys: level >= 10 ? 2 : level >= 6 ? 1 : 0,
  };
}

const sizeOf = (core: number[]): number => (core[core.length - 1] ?? 0) + 3;

/** Where every equation sits: a row and a column through each core position. */
function layout(core: number[], size: number): (Equation & { eq: number })[] {
  const last = core[core.length - 1] ?? 0;
  const spots = core.flatMap((k) => [(i: number) => k * size + i, (i: number) => i * size + k]);
  return spots.map((at) => ({
    nums: core.map(at),
    ops: core.slice(0, -1).map((c) => at(c + 1)),
    eq: at(last + 1),
    result: at(last + 2),
  }));
}

const blankCell = (): Cell => ({ kind: 'void', value: 0, op: null, blank: -1 });

/** Fill the layout with random numbers and signs; null when an equation is not a whole number in range. */
function fill(p: Params, rng: Rng): { cells: Cell[]; equations: Equation[]; size: number } | null {
  const size = sizeOf(p.core);
  const cells = Array.from({ length: size * size }, blankCell);
  const values = new Map<number, number>();
  for (const r of p.core) for (const c of p.core) values.set(r * size + c, rng.int(1, p.max));
  const equations = layout(p.core, size);
  for (const e of equations) {
    const signs = e.ops.map(() => rng.pick(p.ops));
    const nums = e.nums.map((i) => values.get(i) ?? 1);
    const result = evaluate(nums, signs);
    if (result === null || result < 1 || result > MAX_RESULT) return null;
    e.nums.forEach(
      (i, n) => (cells[i] = { kind: 'num', value: nums[n] ?? 1, op: null, blank: -1 }),
    );
    e.ops.forEach((i, n) => (cells[i] = { kind: 'op', value: 0, op: signs[n] ?? '+', blank: -1 }));
    cells[e.eq] = { kind: 'eq', value: 0, op: null, blank: -1 };
    cells[e.result] = { kind: 'num', value: result, op: null, blank: -1 };
  }
  return {
    cells,
    equations: equations.map(({ nums, ops, result }) => ({ nums, ops, result })),
    size,
  };
}

/** Deterministic for the same level and rng. Always solvable: it is built from its own numbers. */
export function generate(level: number, rng: Rng): Puzzle {
  const p = paramsFor(level);
  for (let attempt = 0; attempt <= ATTEMPTS; attempt += 1) {
    // The last attempt uses sums only, which always fit.
    const filled = fill(attempt < ATTEMPTS ? p : { ...p, ops: ['+'] }, rng);
    if (!filled) continue;
    const numbers = filled.cells.flatMap((c, i) => (c.kind === 'num' ? [i] : []));
    const blankCells = rng
      .shuffle(numbers)
      .slice(0, p.blanks)
      .sort((a, b) => a - b);
    blankCells.forEach((i, b) => {
      (filled.cells[i] as Cell).blank = b;
    });
    const solution = blankCells.map((i) => (filled.cells[i] as Cell).value);
    const decoys = Array.from({ length: p.decoys }, () => rng.int(1, p.max));
    return { ...filled, blankCells, solution, tiles: rng.shuffle([...solution, ...decoys]) };
  }
  throw new Error('could not build a grid puzzle');
}
