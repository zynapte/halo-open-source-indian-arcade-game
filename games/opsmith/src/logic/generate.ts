import type { Rng } from '@halo/game-sdk';
import { buildExpression, evaluate, type Op } from '@halo/game-utils';

/** Numbers and a target are given; the player picks the sign for every gap. */
export interface Puzzle {
  numbers: number[];
  target: number;
  /** One valid answer. */
  solution: Op[];
  /** Signs on offer. */
  ops: Op[];
  /** How many times each sign may be used (exactly the answer's signs), or null for unlimited. */
  pool: Partial<Record<Op, number>> | null;
}

const ALL: Op[] = ['+', '-', '*', '/'];
const MAX_TARGET = 999;
const ATTEMPTS = 200;
const MAX_GAPS = 4;
const LIMITED_FROM = 6;

export function paramsFor(level: number): {
  gaps: number;
  ops: Op[];
  max: number;
  limited: boolean;
} {
  return {
    gaps: Math.min(MAX_GAPS, 2 + Math.floor((level - 1) / 3)),
    ops: level < 2 ? ALL.slice(0, 2) : level < 4 ? ALL.slice(0, 3) : ALL,
    max: Math.min(20, 6 + level * 2),
    limited: level >= LIMITED_FROM,
  };
}

const count = (ops: readonly Op[]): Partial<Record<Op, number>> =>
  ops.reduce<Partial<Record<Op, number>>>(
    (pool, op) => ({ ...pool, [op]: (pool[op] ?? 0) + 1 }),
    {},
  );

/** Deterministic for the same level and rng. Always solvable: it is built from its own answer. */
export function generate(level: number, rng: Rng): Puzzle {
  const p = paramsFor(level);
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const { values, ops } = buildExpression(rng, { terms: p.gaps + 1, ops: p.ops, max: p.max });
    const target = evaluate(values, ops);
    if (target === null || target < 1 || target > MAX_TARGET) continue;
    return {
      numbers: values,
      target,
      solution: ops,
      ops: p.ops,
      pool: p.limited ? count(ops) : null,
    };
  }
  return { numbers: [3, 4], target: 7, solution: ['+'], ops: ['+', '-'], pool: null };
}
