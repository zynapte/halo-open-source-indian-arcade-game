import type { Rng } from '@halo/game-sdk';

export type Op = '+' | '-' | '*' | '/';

export const OP_SYMBOL: Record<Op, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };

/**
 * Value of `values[0] ops[0] values[1] ...` with multiplication and division first. Null when a division is not
 * exact (a puzzle only ever has whole numbers).
 */
export function evaluate(values: readonly number[], ops: readonly Op[]): number | null {
  const terms: number[] = [];
  const signs: Op[] = [];
  let current = values[0] ?? 0;
  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i] as Op;
    const next = values[i + 1] ?? 0;
    if (op === '*') current *= next;
    else if (op === '/') {
      if (next === 0 || current % next !== 0) return null;
      current /= next;
    } else {
      terms.push(current);
      signs.push(op);
      current = next;
    }
  }
  terms.push(current);
  return signs.reduce<number>((sum, sign, i) => {
    const term = terms[i + 1] ?? 0;
    return sign === '+' ? sum + term : sum - term;
  }, terms[0] ?? 0);
}

const FACTOR_MAX = 12;

/** A number to put after `op`: a small factor for ×, a divisor of the running product for ÷, anything for + and −. */
function nextNumber(op: Op, running: number, max: number, rng: Rng): number {
  if (op === '*') return rng.int(2, Math.min(FACTOR_MAX, max));
  if (op !== '/') return rng.int(1, max);
  const divisors = Array.from({ length: FACTOR_MAX - 1 }, (_, i) => i + 2).filter(
    (d) => running % d === 0,
  );
  return divisors.length > 0 ? rng.pick(divisors) : 1;
}

/** A random expression with `terms` numbers whose divisions all come out exact. Same rng, same expression. */
export function buildExpression(
  rng: Rng,
  spec: { terms: number; ops: readonly Op[]; max: number },
): { values: number[]; ops: Op[] } {
  const values = [rng.int(1, spec.max)];
  const ops: Op[] = [];
  let running = values[0] ?? 1;
  for (let i = 1; i < spec.terms; i += 1) {
    const op = rng.pick(spec.ops);
    const value = nextNumber(op, running, spec.max, rng);
    ops.push(op);
    values.push(value);
    if (op === '*') running *= value;
    else if (op === '/') running /= value;
    else running = value;
  }
  return { values, ops };
}
