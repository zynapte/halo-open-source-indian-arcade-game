import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { defaultRisk, expectedValue, newApplicant } from './applicants';
import type { Applicant, GameEvent, GameState, Outcome } from './types';

/** The shift gets a little shorter on time as it goes on. */
export const decideTime = (round: number): number =>
  Math.max(CONFIG.minDecideMs, CONFIG.decideMs - round * 250);

export function createGame(mode: string, rng: Rng): GameState {
  return {
    mode,
    time: 0,
    round: 1,
    capital: CONFIG.capital,
    points: 0,
    score: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    applicant: newApplicant(1, rng.fork('applicant-1')),
    timeLeft: decideTime(1),
    phase: 'decide',
    outcome: null,
    resultLeft: 0,
    alive: true,
  };
}

const scoreOf = (s: GameState): number =>
  Math.max(0, Math.round(s.points + (s.capital - CONFIG.capital) * CONFIG.profitShare));

/** One roll per decision, whatever the choice, so a daily seed stays in step for everyone. */
function settle(a: Applicant, approved: boolean, rng: Rng): { defaulted: boolean; delta: number } {
  const roll = rng.next();
  if (!approved) return { defaulted: false, delta: 0 };
  const defaulted = roll < defaultRisk(a);
  return { defaulted, delta: defaulted ? -a.amount * CONFIG.loss : a.amount * CONFIG.rate };
}

/** Approve or reject the applicant at the desk. A timeout counts as a rejection. */
export function decide(
  state: GameState,
  approved: boolean,
  rng: Rng,
  timeout = false,
): GameEvent[] {
  if (!state.alive || state.phase !== 'decide') return [];
  const { defaulted, delta } = settle(
    state.applicant,
    approved,
    rng.fork(`decision-${state.round}`),
  );
  const good = expectedValue(state.applicant) > 0 === approved;
  const outcome: Outcome = { approved, defaulted, delta, good, timeout };
  state.capital += delta;
  state.streak = good ? state.streak + 1 : 0;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  if (good) {
    state.correct += 1;
    const bonus = Math.min(CONFIG.maxStreakBonus, state.streak - 1) * CONFIG.streakBonus;
    state.points += CONFIG.goodPoints + bonus;
  }
  state.score = scoreOf(state);
  state.outcome = outcome;
  state.phase = 'result';
  state.resultLeft = CONFIG.resultMs;
  return [{ type: 'decided', outcome }];
}

function nextApplicant(state: GameState, rng: Rng): GameEvent[] {
  const bankrupt = state.capital <= 0;
  if (bankrupt || state.round >= CONFIG.rounds) {
    state.alive = false;
    return [{ type: 'over', bankrupt }];
  }
  state.round += 1;
  state.applicant = newApplicant(state.round, rng.fork(`applicant-${state.round}`));
  state.timeLeft = decideTime(state.round);
  state.phase = 'decide';
  state.outcome = null;
  return [{ type: 'next' }];
}

/** Runs the clock: the decision timer, then the pause that shows what happened. */
export function advance(state: GameState, dtMs: number, rng: Rng): GameEvent[] {
  if (!state.alive) return [];
  const dt = Math.min(CONFIG.maxStep, dtMs);
  state.time += dt;
  if (state.phase === 'decide') {
    state.timeLeft -= dt;
    return state.timeLeft <= 0 ? decide(state, false, rng, true) : [];
  }
  state.resultLeft -= dt;
  return state.resultLeft <= 0 ? nextApplicant(state, rng) : [];
}
