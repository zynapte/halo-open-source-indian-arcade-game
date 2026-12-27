import type { Rng } from '@halo/game-sdk';
import { buildExpression } from '@halo/game-utils';
import { evaluate, type Op } from './expression';

/** A puzzle: fill the blank slots (null) with tiles so the expression equals `target`. */
export interface Puzzle {
  target: number;
  ops: Op[];
  /** The numbers in order; null where the player has to place a tile. */
  slots: (number | null)[];
  /** What goes in the blanks, in order (one valid answer). */
  solution: number[];
  /** Everything in the tray: the answer plus decoys, shuffled. */
  tiles: number[];
}

interface Params {
  terms: number;
  ops: Op[];
  max: number;
  fixed: number;
  decoys: number;
}

const MAX_TERMS = 6;
const MAX_TARGET = 999;
const ATTEMPTS = 200;

export function paramsFor(level: number): Params {
  const ops: Op[] = ['+', '-'];
  if (level >= 3) ops.push('*');
  if (level >= 6) ops.push('/');
  return {
    terms: Math.min(MAX_TERMS, 3 + Math.floor(level / 3)),
    ops,
    max: Math.min(25, 9 + level * 2),
    fixed: level < 8 ? 1 : 0,
    decoys: level >= 9 ? 2 : level >= 4 ? 1 : 0,
  };
}

/** Deterministic for the same level and rng. Always solvable: it is built from its own answer. */
export function generate(level: number, rng: Rng): Puzzle {
  const p = paramsFor(level);
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const { values, ops } = buildExpression(rng, p);
    const target = evaluate(values, ops);
    if (target === null || target < 1 || target > MAX_TARGET) continue;
    const slots = values.map((v, i) => (i < p.fixed ? v : null));
    const solution = values.slice(p.fixed);
    const decoys = Array.from({ length: p.decoys }, () => rng.int(1, p.max));
    return { target, ops, slots, solution, tiles: rng.shuffle([...solution, ...decoys]) };
  }
  return { target: 7, ops: ['+'], slots: [3, null], solution: [4], tiles: [4] };
}
