import type { Rng } from '@halo/game-sdk';
import { aiWinBonus } from '@halo/game-utils';
import { CONFIG } from '../config';
import { emptyCells, type Cell, type Size } from './board';
import { resolve, type Step } from './engine';

export type Kind = 'human' | 'ai';
export type Level = 'easy' | 'medium' | 'hard';

export interface Stats {
  captured: number;
  bestChain: number;
  knockouts: number;
}

export interface GameState {
  mode: string;
  seed: string;
  cols: number;
  rows: number;
  kinds: Kind[];
  level: Level;
  cells: Cell[];
  turn: number;
  moved: boolean[];
  eliminated: boolean[];
  winner: number | null;
  turns: number;
  /** Progress of the first player, used for the score. */
  stats: Stats;
}

export const sizeOf = (s: Pick<GameState, 'cols' | 'rows'>): Size => ({
  cols: s.cols,
  rows: s.rows,
});

/** Seats and difficulty for a mode id: `ai-hard`, `pass3`, ... Unknown ids fall back to a 2 player match. */
export function setupFor(mode: string): { kinds: Kind[]; level: Level } {
  const pass = /^pass([2-4])$/.exec(mode);
  if (pass)
    return {
      kinds: Array.from({ length: Number(pass[1]) }, () => 'human' as const),
      level: 'medium',
    };
  const level = mode === 'ai-hard' ? 'hard' : mode === 'ai-easy' ? 'easy' : 'medium';
  return { kinds: ['human', 'ai'], level };
}

export const isPass = (s: Pick<GameState, 'kinds'>): boolean => !s.kinds.includes('ai');

export function createGame(mode: string, seed: string, _rng?: Rng): GameState {
  const { kinds, level } = setupFor(mode === 'daily' ? 'ai-medium' : mode);
  const size = { cols: CONFIG.cols, rows: CONFIG.rows };
  return {
    mode,
    seed,
    ...size,
    kinds,
    level,
    cells: emptyCells(size),
    turn: 0,
    moved: kinds.map(() => false),
    eliminated: kinds.map(() => false),
    winner: null,
    turns: 0,
    stats: { captured: 0, bestChain: 0, knockouts: 0 },
  };
}

/** A cell can take an orb when it is empty or already yours. */
export function canPlace(state: GameState, index: number): boolean {
  const cell = state.cells[index];
  return !!cell && state.winner === null && (cell.owner === -1 || cell.owner === state.turn);
}

function nextSeat(state: GameState, eliminated: boolean[]): number {
  const n = state.kinds.length;
  for (let step = 1; step <= n; step++) {
    const seat = (state.turn + step) % n;
    if (!eliminated[seat]) return seat;
  }
  return state.turn;
}

export interface Played {
  state: GameState;
  steps: Step[];
  explosions: number;
}

/** Place an orb for whoever's turn it is. Returns null when the move is not allowed. */
export function play(state: GameState, index: number): Played | null {
  if (!canPlace(state, index)) return null;
  const moved = state.moved.map((m, i) => m || i === state.turn);
  const out = resolve(
    state.cells,
    sizeOf(state),
    { seat: state.turn, index },
    { moved, eliminated: state.eliminated },
  );
  const eliminated = state.eliminated.map((e, i) => e || out.knockedOut.includes(i));
  const mine = state.turn === 0;
  const stats: Stats = mine
    ? {
        captured: state.stats.captured + out.captured,
        bestChain: Math.max(state.stats.bestChain, out.explosions),
        knockouts: state.stats.knockouts + out.knockedOut.filter((s) => s !== 0).length,
      }
    : state.stats;
  const next: GameState = {
    ...state,
    cells: out.cells,
    moved,
    eliminated,
    winner: out.winner,
    turns: state.turns + 1,
    turn: out.winner === null ? nextSeat(state, eliminated) : state.turn,
    stats,
  };
  return { state: next, steps: out.steps, explosions: out.explosions };
}

/** Score for the first player: a win is worth a lot, captures, chains and knockouts add up. */
export function finalScore(state: GameState): number {
  const { captured, bestChain, knockouts } = state.stats;
  const win = state.winner === 0 ? aiWinBonus(CONFIG.winScore, state.level) : 0;
  return (
    win +
    captured * CONFIG.perCaptured +
    bestChain * CONFIG.perChain +
    knockouts * CONFIG.perKnockout
  );
}
