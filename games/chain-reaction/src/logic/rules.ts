import type { Orb } from './types';

/**
 * Two neighbouring orbs are linked when their numbers add up to the level target,
 * or one is a multiple of the other. A 1 only links by sum (otherwise it links to everything).
 */
export function linked(a: Orb, b: Orb, target: number): boolean {
  if (a.value + b.value === target) return true;
  if (a.value === 1 || b.value === 1) return false;
  return a.value % b.value === 0 || b.value % a.value === 0;
}
