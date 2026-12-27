import type { Rng } from '@halo/game-sdk';

export interface MathCard {
  id: string;
  expression: string;
  value: number;
  isLowest: boolean;
}

export type MathTier = 1 | 2 | 3 | 4;

export function tierForRound(round: number): MathTier {
  if (round <= 3) return 1;
  if (round <= 8) return 2;
  if (round <= 14) return 3;
  return 4;
}

export function cardCountForRound(round: number): number {
  return round <= 4 ? 4 : 6;
}

interface ExpressionResult {
  expression: string;
  value: number;
}

function genTier1(rng: Rng, targetVal?: number): ExpressionResult {
  if (targetVal !== undefined) {
    if (rng.chance(0.5)) {
      const a = rng.int(1, Math.max(1, targetVal - 1));
      return { expression: `${a} + ${targetVal - a}`, value: targetVal };
    }
    const b = rng.int(1, 9);
    return { expression: `${targetVal + b} - ${b}`, value: targetVal };
  }
  const kind = rng.int(1, 3);
  if (kind === 1) {
    const val = rng.int(2, 25);
    return { expression: `${val}`, value: val };
  }
  if (kind === 2) {
    const a = rng.int(2, 12);
    const b = rng.int(2, 12);
    return { expression: `${a} + ${b}`, value: a + b };
  }
  const a = rng.int(6, 25);
  const b = rng.int(1, a - 1);
  return { expression: `${a} - ${b}`, value: a - b };
}

function genTier2(rng: Rng): ExpressionResult {
  const kind = rng.int(1, 4);
  if (kind === 1) {
    const a = rng.int(2, 9);
    const b = rng.int(2, 9);
    return { expression: `${a} × ${b}`, value: a * b };
  }
  if (kind === 2) {
    const div = rng.int(2, 6);
    const ans = rng.int(2, 9);
    return { expression: `${div * ans} ÷ ${div}`, value: ans };
  }
  return genTier1(rng);
}

function genTier3(rng: Rng): ExpressionResult {
  const kind = rng.int(1, 4);
  if (kind === 1) {
    const frac = rng.pick([
      { label: '1/2', denom: 2 },
      { label: '1/4', denom: 4 },
      { label: '1/3', denom: 3 },
    ]);
    const ans = rng.int(2, 12);
    return { expression: `${frac.label} of ${ans * frac.denom}`, value: ans };
  }
  if (kind === 2) {
    const pct = rng.pick([
      { label: '50%', mul: 2 },
      { label: '25%', mul: 4 },
      { label: '10%', mul: 10 },
    ]);
    const ans = rng.int(2, 8);
    return { expression: `${pct.label} of ${ans * pct.mul}`, value: ans };
  }
  if (kind === 3) {
    const n = rng.int(2, 8);
    return { expression: `${n}²`, value: n * n };
  }
  const rootAns = rng.int(3, 9);
  return { expression: `√${rootAns * rootAns}`, value: rootAns };
}

function genTier4(rng: Rng): ExpressionResult {
  const kind = rng.int(1, 4);
  if (kind === 1) {
    const a = rng.int(1, 15);
    const b = rng.int(a + 1, a + 15);
    return { expression: `${a} - ${b}`, value: a - b };
  }
  if (kind === 2) {
    const neg = -rng.int(2, 12);
    const add = rng.int(1, 10);
    return { expression: `${neg} + ${add}`, value: neg + add };
  }
  if (kind === 3) {
    const a = -rng.int(1, 6);
    const b = rng.int(2, 4);
    return { expression: `${a} × ${b}`, value: a * b };
  }
  return rng.chance(0.5) ? genTier2(rng) : genTier3(rng);
}

export function generateExpression(rng: Rng, tier: MathTier): ExpressionResult {
  if (tier === 1) return genTier1(rng);
  if (tier === 2) return genTier2(rng);
  if (tier === 3) return genTier3(rng);
  return genTier4(rng);
}

export function generateRoundCards(rng: Rng, round: number): MathCard[] {
  const count = cardCountForRound(round);
  const tier = tierForRound(round);
  const usedValues = new Set<number>();
  const cards: Array<{ expression: string; value: number }> = [];

  for (let attempt = 0; attempt < 200 && cards.length < count; attempt++) {
    const res = generateExpression(rng, tier);
    if (!usedValues.has(res.value)) {
      usedValues.add(res.value);
      cards.push(res);
    }
  }

  while (cards.length < count) {
    const fallback = 50 + cards.length * 3;
    if (!usedValues.has(fallback)) {
      usedValues.add(fallback);
      cards.push({ expression: `${fallback}`, value: fallback });
    }
  }

  let minVal = Infinity;
  cards.forEach((c) => {
    if (c.value < minVal) minVal = c.value;
  });

  const shuffled = rng.shuffle(cards);
  return shuffled.map((c, i) => ({
    id: `card-${round}-${i}-${c.value}`,
    expression: c.expression,
    value: c.value,
    isLowest: c.value === minVal,
  }));
}
