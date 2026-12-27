import { CONFIG } from '../config';
import type { GameState, PopEvent } from './types';

/** Level 1 until the first batch of primes is popped; every `primesPerLevel` primes is a level. */
export const levelOf = (primes: number): number => 1 + Math.floor(primes / CONFIG.primesPerLevel);

/** 0..1 progress toward the next level. */
export const levelProgress = (primes: number): number =>
  (primes % CONFIG.primesPerLevel) / CONFIG.primesPerLevel;

export interface Rewards {
  events: PopEvent[];
  bonus: number;
  reliefMs: number;
  hints: number;
  discovered: number[];
}

interface PopFacts {
  sum: number;
  combo: number;
  tilesLeft: number;
}

/** Everything a prime pop earns beyond its base score: level ups, collection, combo milestones, clears. */
export function rewardsFor(before: GameState, facts: PopFacts): Rewards {
  const events: PopEvent[] = [];
  let reliefMs = 0;
  let hints = 0;
  let discovered = before.discovered;
  const primes = before.primesPopped + 1;
  if (CONFIG.collection.includes(facts.sum) && !discovered.includes(facts.sum)) {
    discovered = [...discovered, facts.sum];
    events.push({ type: 'newPrime', prime: facts.sum, bonus: CONFIG.newPrimeBonus });
    if (discovered.length === CONFIG.collection.length) {
      events.push({ type: 'collection', bonus: CONFIG.collectionBonus });
    }
  }
  if (CONFIG.comboMilestones.includes(facts.combo)) {
    events.push({
      type: 'milestone',
      combo: facts.combo,
      bonus: facts.combo * CONFIG.milestoneBonus,
    });
    reliefMs += CONFIG.milestoneReliefMs;
  }
  if (levelOf(primes) > levelOf(before.primesPopped)) {
    const level = levelOf(primes);
    events.push({ type: 'levelUp', level, bonus: level * CONFIG.levelUpBonus });
    reliefMs += CONFIG.levelUpReliefMs;
    hints += 1;
  }
  if (facts.tilesLeft === 0) events.push({ type: 'clear', bonus: CONFIG.clearBonus });
  const bonus = events.reduce((total, e) => total + e.bonus, 0);
  return { events, bonus, reliefMs, hints, discovered };
}
