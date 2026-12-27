import { clamp } from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { CONFIG, JOBS, NAMES, PURPOSES } from '../config';
import type { Applicant } from './types';

const SCORE_MIN = 300;
const SCORE_SPAN = 600;

/** How likely this applicant is to default, read straight off the file the player sees. */
export function defaultRisk(a: Applicant): number {
  if (a.fraud) return 1;
  const credit = 0.5 * (1 - (a.score - SCORE_MIN) / SCORE_SPAN);
  const debt = 0.3 * Math.max(0, a.debt / 100 - 0.35);
  const burden = 0.25 * Math.max(0, a.amount / (a.income * 12) - 0.8);
  const steady = 0.04 * (Math.min(a.years, 5) / 5);
  return clamp(0.04 + credit + debt + burden - steady, 0.02, 0.92);
}

/** What approving is worth on average, in thousands: positive means approve. */
export function expectedValue(a: Applicant): number {
  const p = defaultRisk(a);
  return (1 - p) * a.amount * CONFIG.rate - p * a.amount * CONFIG.loss;
}

/** Early files are clear-cut; later ones mix good and bad signs, so the call gets harder. */
function noiseFor(round: number): number {
  return clamp(0.15 + round * 0.025, 0.15, 0.7);
}

/** Everything comes from the rng, so a daily seed deals the same applicants to everyone. */
export function newApplicant(round: number, rng: Rng): Applicant {
  const job = rng.int(0, JOBS.length - 1);
  const range = JOBS[job]?.income ?? [20, 40];
  const income = rng.int(range[0], range[1]);
  const quality = rng.chance(0.5) ? 0.75 + rng.next() * 0.25 : rng.next() * 0.3;
  const noise = noiseFor(round);
  const mixed = clamp(quality + (rng.next() - 0.5) * 2 * noise, 0, 1);
  const score = Math.round(SCORE_MIN + SCORE_SPAN * mixed);
  const debt = Math.round(clamp(70 * (1 - quality) + (rng.next() - 0.5) * 60 * noise, 0, 90));
  const reach = 0.25 + (1 - quality) * 1.2 + rng.next() * 0.3;
  const fraudChance = Math.min(CONFIG.fraud.max, CONFIG.fraud.base + CONFIG.fraud.perRound * round);
  return {
    name: rng.pick(NAMES),
    job,
    income,
    score,
    debt,
    years: rng.int(0, 15),
    amount: clamp(Math.round((income * 12 * reach) / 5) * 5, 5, CONFIG.maxAmount),
    purpose: rng.int(0, PURPOSES.length - 1),
    fraud: rng.chance(fraudChance),
  };
}
