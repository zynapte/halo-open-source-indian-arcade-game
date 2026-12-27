import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import {
  airTime,
  flightFor,
  hitTime,
  meterPos,
  swingQuality,
  tipQuality,
  tipSpeed,
  type Flight,
} from './physics';

export type Phase = 'tip' | 'air' | 'flight' | 'result' | 'over';
export type Outcome = 'hit' | 'caught' | 'missed-tip' | 'missed-swing';

export interface Attempt {
  outcome: Outcome;
  distance: number;
  lengths: number;
  perfect: boolean;
}

export interface GameState {
  mode: string;
  seed: string;
  attempt: number;
  phase: Phase;
  meterMs: number;
  tipQ: number;
  vy0: number;
  airT: number;
  swingT: number;
  swingQ: number;
  flight: Flight | null;
  flightT: number;
  wind: number;
  fielders: number[];
  attempts: Attempt[];
  score: number;
}

/** Wind and fielder positions for one attempt, from that attempt's own random fork. */
export function conditionsFor(rng: Rng, attempt: number): { wind: number; fielders: number[] } {
  const own = rng.fork(`attempt-${attempt}`);
  const wind = Math.round((own.next() * 2 - 1) * CONFIG.windMax * 10) / 10;
  return { wind, fielders: [own.int(16, 28), own.int(34, 48)] };
}

function freshAttempt(base: GameState, attempt: number, rng: Rng): GameState {
  return {
    ...base,
    attempt,
    phase: 'tip',
    meterMs: 0,
    tipQ: 0,
    vy0: 0,
    airT: 0,
    swingT: 0,
    swingQ: 0,
    flight: null,
    flightT: 0,
    ...conditionsFor(rng, attempt),
  };
}

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  const empty = { mode, seed, attempts: [], score: 0 } as unknown as GameState;
  return freshAttempt(empty, 0, rng);
}

export const periodFor = (attempt: number): number =>
  CONFIG.meterPeriods[Math.min(attempt, CONFIG.meterPeriods.length - 1)] ?? 1200;

export const markerPos = (state: GameState): number =>
  meterPos(state.meterMs, periodFor(state.attempt));

function conclude(state: GameState, result: Attempt): GameState {
  const attempts = [...state.attempts, result];
  return { ...state, phase: 'result', attempts, score: state.score + result.lengths };
}

const miss = (outcome: Outcome): Attempt => ({ outcome, distance: 0, lengths: 0, perfect: false });

/** Tap the tip meter: a clean tip pops the gilli up, a bad one wastes the turn. */
export function tip(state: GameState): GameState {
  if (state.phase !== 'tip') return state;
  const quality = tipQuality(markerPos(state));
  if (quality < CONFIG.tipMinQuality)
    return conclude({ ...state, tipQ: quality }, miss('missed-tip'));
  return { ...state, phase: 'air', tipQ: quality, vy0: tipSpeed(quality), airT: 0 };
}

/** Tap while the gilli is in the air to swing the danda. */
export function swing(state: GameState): GameState {
  if (state.phase !== 'air') return state;
  const hitT = hitTime(state.vy0);
  const quality = swingQuality(state.airT, hitT);
  if (quality <= 0) return conclude(state, miss('missed-swing'));
  const flight = flightFor({ swingT: state.airT, hitT, quality }, state.wind);
  return { ...state, phase: 'flight', swingT: state.airT, swingQ: quality, flight, flightT: 0 };
}

const caughtBy = (state: GameState, distance: number): boolean =>
  state.fielders.some((f) => Math.abs(distance - f) <= CONFIG.fielderCatchRadius);

/** The flight has landed: a fielder underneath makes it a catch, otherwise it is measured in danda lengths. */
export function land(state: GameState): GameState {
  if (state.phase !== 'flight' || !state.flight) return state;
  const distance = state.flight.distance;
  if (caughtBy(state, distance)) return conclude(state, { ...miss('caught'), distance });
  const perfect = state.tipQ >= CONFIG.perfectAt && state.swingQ >= CONFIG.perfectAt;
  const lengths = Math.round(
    (distance / CONFIG.dandaLength) * (1 + (perfect ? CONFIG.perfectBonus : 0)),
  );
  return conclude(state, { outcome: 'hit', distance, lengths, perfect });
}

/** Clock for the meter, the gilli in the air, and the flight. */
export function tick(state: GameState, dtMs: number): GameState {
  if (state.phase === 'tip') return { ...state, meterMs: state.meterMs + dtMs };
  if (state.phase === 'flight' && state.flight) {
    const flightT = state.flightT + dtMs / 1000;
    return flightT >= state.flight.hangS
      ? land({ ...state, flightT: state.flight.hangS })
      : { ...state, flightT };
  }
  if (state.phase !== 'air') return state;
  const airT = state.airT + dtMs / 1000;
  return airT > airTime(state.vy0)
    ? conclude({ ...state, airT }, miss('missed-swing'))
    : { ...state, airT };
}

/** After a result: next turn, or the end of the run. */
export function nextAttempt(state: GameState, rng: Rng): GameState {
  if (state.phase !== 'result') return state;
  if (state.attempts.length >= CONFIG.attempts) return { ...state, phase: 'over' };
  return freshAttempt(state, state.attempts.length, rng);
}
