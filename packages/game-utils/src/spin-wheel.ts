/**
 * The reward wheel: spins are earned by finishing the daily challenges and seasonal challenges, and each spin
 * lands on coins, a life, or an in-game item. Pure rules only; the app owns the spins balance and applies rewards.
 */

export type SpinItem = 'xp-boost' | 'coin-boost' | 'streak-freeze';

export type SpinReward =
  | { kind: 'coins'; amount: number }
  /** One extra life in every game. */
  | { kind: 'life'; amount: number }
  | { kind: 'item'; item: SpinItem };

export interface WheelSegment {
  id: string;
  reward: SpinReward;
  /** Relative chance of landing here. */
  weight: number;
}

/** Eight segments, in the order they are drawn clockwise from the top. Coins are common, big prizes rare. */
export const WHEEL: readonly WheelSegment[] = [
  { id: 'coins-20', reward: { kind: 'coins', amount: 20 }, weight: 30 },
  { id: 'life', reward: { kind: 'life', amount: 1 }, weight: 14 },
  { id: 'coins-50', reward: { kind: 'coins', amount: 50 }, weight: 22 },
  { id: 'xp-boost', reward: { kind: 'item', item: 'xp-boost' }, weight: 10 },
  { id: 'coins-100', reward: { kind: 'coins', amount: 100 }, weight: 6 },
  { id: 'coin-boost', reward: { kind: 'item', item: 'coin-boost' }, weight: 10 },
  { id: 'coins-150', reward: { kind: 'coins', amount: 150 }, weight: 4 },
  { id: 'streak-freeze', reward: { kind: 'item', item: 'streak-freeze' }, weight: 4 },
];

const TOTAL_WEIGHT = WHEEL.reduce((sum, s) => sum + s.weight, 0);

/** The segment for a roll in [0, 1): walks the weights, so heavier segments catch more of the range. */
export function pickSegment(roll: number): number {
  let left = Math.min(Math.max(roll, 0), 0.999999) * TOTAL_WEIGHT;
  for (let i = 0; i < WHEEL.length; i += 1) {
    left -= WHEEL[i]?.weight ?? 0;
    if (left < 0) return i;
  }
  return WHEEL.length - 1;
}

/** Degrees the wheel must turn (clockwise) so segment `index` stops under the pointer at the top. */
export function stopAngle(index: number): number {
  const size = 360 / WHEEL.length;
  return 360 - (index + 0.5) * size;
}

/** Average coins one spin is worth, counting each item as `itemValue` coins. Handy for tuning the odds. */
export function expectedCoins(itemValue: number, lifeValue: number): number {
  return WHEEL.reduce((sum, s) => {
    const r = s.reward;
    const value =
      r.kind === 'coins' ? r.amount : r.kind === 'life' ? r.amount * lifeValue : itemValue;
    return sum + (value * s.weight) / TOTAL_WEIGHT;
  }, 0);
}
