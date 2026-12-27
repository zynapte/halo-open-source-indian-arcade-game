import type { Rng } from '@halo/game-sdk';

/** How much a full-power shake changes each face's weight. Face 6 gains most, face 1 loses most. */
const SHIFT = [-0.6, -0.45, -0.1, 0.5, 1.2, 2.2] as const;

/** Odds of each face (1 to 6) for a shake of `power` (0..1). Power 0 is a fair die. */
export function faceOdds(power: number): number[] {
  const p = Math.max(0, Math.min(1, power));
  const weights = SHIFT.map((s) => 1 + s * p);
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => w / total);
}

/** Roll a die from `rng`. A harder shake leans the odds toward high numbers but never fixes the result. */
export function rollDie(rng: Rng, power: number): number {
  if (power <= 0) return rng.int(1, 6);
  const pick = rng.next();
  let acc = 0;
  const odds = faceOdds(power);
  for (let face = 0; face < odds.length; face += 1) {
    acc += odds[face] ?? 0;
    if (pick < acc) return face + 1;
  }
  return 6;
}
