import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { rollDie } from './dice';
import { generateBoard, isSnakeHead, resolve, STANDARD, type Board } from './board';

export type Phase = 'idle' | 'rolled' | 'cpu' | 'over';

export type Kind = 'human' | 'cpu';

export interface Move {
  who: number;
  roll: number;
  from: number;
  /** Square after the dice move (before any snake or ladder). */
  landed: number;
  to: number;
  via: 'ladder' | 'snake' | null;
  rerolls: number;
}

export interface GameState {
  mode: string;
  seed: string;
  board: Board;
  /** Who plays each seat: classic and daily are you against a CPU, party modes are all people on one device. */
  kinds: Kind[];
  /** Square of each player; 0 means not on the board yet. */
  pos: number[];
  turn: number;
  phase: Phase;
  rolls: number;
  lastRoll: number;
  rerolls: number[];
  turns: number[];
  winner: number | null;
}

/** Seats for a mode: `party3` is three people passing the device, anything else is you against the CPU. */
export function kindsFor(mode: string): Kind[] {
  const party = /^party([2-4])$/.exec(mode);
  if (party) return Array.from({ length: Number(party[1]) }, () => 'human' as const);
  return ['human', 'cpu'];
}

export const isParty = (state: Pick<GameState, 'kinds'>): boolean => !state.kinds.includes('cpu');

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  const kinds = kindsFor(mode);
  const zeros = kinds.map(() => 0);
  return {
    mode,
    seed,
    board: mode === 'daily' ? generateBoard(rng.fork('layout')) : STANDARD,
    kinds,
    pos: zeros,
    turn: 0,
    phase: 'idle',
    rolls: 0,
    lastRoll: 0,
    rerolls: kinds.map(() => CONFIG.rerolls),
    turns: zeros,
    winner: null,
  };
}

/** The square a roll leads to: no move if it would overshoot 100. */
export function target(
  state: GameState,
  who: number,
  roll: number,
): { landed: number; final: number; via: 'ladder' | 'snake' | null } {
  const from = state.pos[who] ?? 0;
  const landed = from + roll > CONFIG.last ? from : from + roll;
  return { landed, ...resolve(state.board, landed) };
}

/** Daily boards are ranked on equal terms, so shaking never changes their dice. */
const luck = (state: GameState, power: number): number => (state.mode === 'daily' ? 0 : power);

function dice(state: GameState, rng: Rng, salt: string, power = 0): number {
  return rollDie(rng.fork(`${salt}-${state.rolls}`), luck(state, power));
}

/** The person whose turn it is rolls. Allowed only at the start of a human turn. */
export function roll(state: GameState, rng: Rng, power = 0): GameState {
  if (state.phase !== 'idle') return state;
  const lastRoll = dice(state, rng, 'roll', power);
  return { ...state, phase: 'rolled', lastRoll, rolls: state.rolls + 1 };
}

/** Player throws the die again (a limited resource) instead of taking the roll. */
export function reroll(state: GameState, rng: Rng, power = 0): GameState {
  if (state.phase !== 'rolled' || (state.rerolls[state.turn] ?? 0) <= 0) return state;
  const rerolls = state.rerolls.map((n, i) => (i === state.turn ? n - 1 : n));
  return { ...state, rerolls, lastRoll: dice(state, rng, 'reroll', power), rolls: state.rolls + 1 };
}

/** Apply a roll for `who`; a 6 earns an extra turn. Play passes to the next seat. */
export function applyMove(
  state: GameState,
  who: number,
  roll: number,
): { state: GameState; move: Move } {
  const from = state.pos[who] ?? 0;
  const { landed, final, via } = target(state, who, roll);
  const pos = state.pos.map((p, i) => (i === who ? final : p));
  const turns = state.turns.map((t, i) => (i === who ? t + 1 : t));
  const won = final === CONFIG.last;
  const next = roll === 6 && !won ? who : (who + 1) % state.kinds.length;
  const phase: Phase = won ? 'over' : state.kinds[next] === 'cpu' ? 'cpu' : 'idle';
  const move: Move = { who, roll, from, landed, to: final, via, rerolls: state.rerolls[who] ?? 0 };
  return { state: { ...state, pos, turns, turn: next, phase, winner: won ? who : null }, move };
}

/** The current person keeps the rolled number and moves. */
export function confirm(state: GameState): { state: GameState; move: Move } | null {
  if (state.phase !== 'rolled') return null;
  return applyMove(state, state.turn, state.lastRoll);
}

/** The CPU takes its whole turn: rolls, rerolls if the roll lands on a snake head, then moves. */
export function cpuTurn(state: GameState, rng: Rng): { state: GameState; move: Move } | null {
  if (state.phase !== 'cpu' || state.kinds[state.turn] !== 'cpu') return null;
  const who = state.turn;
  let current = { ...state, rolls: state.rolls + 1 };
  let value = dice(state, rng, 'cpu');
  while (
    (current.rerolls[who] ?? 0) > 0 &&
    isSnakeHead(current.board, target(current, who, value).landed)
  ) {
    const rerolls = current.rerolls.map((n, i) => (i === who ? n - 1 : n));
    current = { ...current, rerolls, rolls: current.rolls + 1 };
    value = dice(current, rng, 'cpureroll');
  }
  return applyMove(current, who, value);
}

/** Final score: a human win pays more the fewer turns it took; otherwise the first player's progress. */
export function finalScore(state: GameState): number {
  const who = state.winner ?? 0;
  if (state.winner === null || state.kinds[who] === 'cpu') {
    return (state.pos[0] ?? 0) * CONFIG.progressScore;
  }
  const saved = Math.max(0, CONFIG.parTurns - (state.turns[who] ?? 0)) * CONFIG.perTurnSaved;
  return CONFIG.winScore + saved + (state.rerolls[who] ?? 0) * CONFIG.perRerollLeft;
}
