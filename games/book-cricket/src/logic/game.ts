import type { Rng } from '@halo/game-sdk';
import { CONFIG, type Style } from '../config';

export type Status = 'playing' | 'won' | 'lost';

export interface Ball {
  page: number;
  digit: number;
  runs: number;
  out: boolean;
  style: Style;
}

export interface GameState {
  mode: string;
  seed: string;
  target: number;
  balls: number;
  wickets: number;
  runs: number;
  history: Ball[];
  status: Status;
}

export const maxBalls = (): number => CONFIG.oversPerInnings * CONFIG.ballsPerOver;

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  const target = CONFIG.targetMin + rng.fork('target').int(0, CONFIG.targetSpread);
  return { mode, seed, target, balls: 0, wickets: 0, runs: 0, history: [], status: 'playing' };
}

/** Runs a last digit is worth: 0 is out, 1-6 are runs, 7-9 are dot balls. */
export const runsForDigit = (digit: number): number => (digit >= 1 && digit <= 6 ? digit : 0);

/** Pick a last digit using the weight table of the chosen batting style. */
export function pickDigit(rng: Rng, style: Style): number {
  let roll = rng.next() * 100;
  const weights = CONFIG.weights[style];
  for (let digit = 0; digit < weights.length; digit++) {
    roll -= weights[digit] ?? 0;
    if (roll < 0) return digit;
  }
  return weights.length - 1;
}

/** The page the book falls open on: any page 1-199 whose last digit is the picked digit. */
export function pageFor(rng: Rng, digit: number): number {
  const tens = rng.int(digit === 0 ? 1 : 0, Math.floor((CONFIG.pages - digit) / 10));
  return tens * 10 + digit;
}

export const ballsLeft = (state: GameState): number => maxBalls() - state.balls;
export const wicketsLeft = (state: GameState): number => CONFIG.wickets - state.wickets;
export const needed = (state: GameState): number => Math.max(0, state.target - state.runs);

function settle(state: GameState): GameState {
  if (state.runs >= state.target) return { ...state, status: 'won' };
  if (state.wickets >= CONFIG.wickets || state.balls >= maxBalls())
    return { ...state, status: 'lost' };
  return state;
}

/** Face one ball: open the book, read the last digit, update the innings. */
export function play(
  state: GameState,
  style: Style,
  rng: Rng,
): { state: GameState; ball: Ball } | null {
  if (state.status !== 'playing') return null;
  const own = rng.fork(`ball-${state.balls}`);
  const digit = pickDigit(own, style);
  const ball: Ball = {
    page: pageFor(own, digit),
    digit,
    runs: runsForDigit(digit),
    out: digit === 0,
    style,
  };
  const next = settle({
    ...state,
    balls: state.balls + 1,
    wickets: state.wickets + (ball.out ? 1 : 0),
    runs: state.runs + ball.runs,
    history: [...state.history, ball],
  });
  return { state: next, ball };
}

/** Final score: runs, plus a bonus for winning with wickets and balls to spare. */
export function finalScore(state: GameState): number {
  if (state.status !== 'won') return state.runs;
  return (
    state.runs +
    CONFIG.winBonus +
    wicketsLeft(state) * CONFIG.perWicketLeft +
    ballsLeft(state) * CONFIG.perBallLeft
  );
}

/** "2.3" means two overs and three balls. */
export const oversText = (balls: number): string =>
  `${Math.floor(balls / CONFIG.ballsPerOver)}.${balls % CONFIG.ballsPerOver}`;

export function shotName(ball: Ball): string {
  if (ball.out) return 'OUT!';
  if (ball.runs === 6) return 'SIX!';
  if (ball.runs === 4) return 'FOUR!';
  return ball.runs === 0 ? 'Dot ball' : `${ball.runs} run${ball.runs > 1 ? 's' : ''}`;
}
