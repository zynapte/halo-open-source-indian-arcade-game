import { climb, type WordEntry } from './difficulty';
export type { WordEntry };
import type { LivesMode, Rng } from '@halo/game-sdk';
import { livesFor } from '@halo/game-utils';
import { CONFIG } from '../config';
import { WORDS } from './words';

export type Status = 'playing' | 'won' | 'lost' | 'over';

export interface GameState {
  mode: string;
  seed: string;
  round: number;
  word: string;
  category: string;
  guessed: string[];
  wrong: number;
  /** Wrong guesses a round allows: `CONFIG.maxWrong` scaled by the lives mode. */
  maxWrong: number;
  hints: number;
  score: number;
  streak: number;
  solved: number;
  lastGain: number;
  status: Status;
}

/** Every word once, in an order fixed by the seed (so Daily is the same for everyone). */
export function wordOrder(rng: Rng): WordEntry[] {
  const all = Object.entries(WORDS).flatMap(([category, words]) =>
    words.map((word) => ({ word, category })),
  );
  return rng.fork('order').shuffle(all);
}

export const isDaily = (mode: string): boolean => mode === 'daily';

/** The word for a round. Endless runs get harder as they go; Daily keeps the shared order. */
export function wordFor(mode: string, rng: Rng, round: number): WordEntry {
  const order = wordOrder(rng);
  return isDaily(mode) ? (order[round % order.length] as WordEntry) : climb(order, round);
}
export const totalRounds = (mode: string): number =>
  isDaily(mode) ? CONFIG.dailyRounds : Infinity;

type Carry = Pick<
  GameState,
  'mode' | 'seed' | 'score' | 'streak' | 'solved' | 'hints' | 'maxWrong'
>;

function roundState(carry: Carry, round: number, entry: WordEntry): GameState {
  return {
    ...carry,
    round,
    word: entry.word,
    category: entry.category,
    guessed: [],
    wrong: 0,
    lastGain: 0,
    status: 'playing',
  };
}

export function createGame(
  mode: string,
  seed: string,
  rng: Rng,
  livesMode: LivesMode = 'standard',
): GameState {
  const entry = wordFor(mode, rng, 0);
  return roundState(
    {
      mode,
      seed,
      score: 0,
      streak: 0,
      solved: 0,
      hints: CONFIG.hintsPerRun,
      maxWrong: livesFor(livesMode, CONFIG.maxWrong),
    },
    0,
    entry,
  );
}

export const isRevealed = (state: GameState, letter: string): boolean =>
  state.guessed.includes(letter);
export const isSolved = (state: GameState): boolean =>
  [...state.word].every((l) => state.guessed.includes(l));
export const masked = (state: GameState): string[] =>
  [...state.word].map((l) => (isRevealed(state, l) ? l : '_'));

function winPoints(state: GameState): number {
  const base = state.word.length * CONFIG.scores.perLetter;
  // Lives left are scored on the game's own 6-life scale, so a mode changes the risk but not the points.
  const left = Math.round(((state.maxWrong - state.wrong) / state.maxWrong) * CONFIG.maxWrong);
  const lives = left * CONFIG.scores.perLifeLeft;
  return base + lives + state.streak * CONFIG.scores.perStreak;
}

function conclude(state: GameState): GameState {
  if (isSolved(state)) {
    const gain = winPoints(state);
    return {
      ...state,
      status: 'won',
      score: state.score + gain,
      lastGain: gain,
      streak: state.streak + 1,
      solved: state.solved + 1,
    };
  }
  if (state.wrong >= state.maxWrong) return { ...state, status: 'lost', streak: 0 };
  return state;
}

/** Guess one letter A-Z. Repeats and guesses outside a live round change nothing. */
export function guess(state: GameState, letter: string): GameState {
  const l = letter.toUpperCase();
  if (state.status !== 'playing' || !/^[A-Z]$/.test(l) || state.guessed.includes(l)) return state;
  return conclude({
    ...state,
    guessed: [...state.guessed, l],
    wrong: state.wrong + (state.word.includes(l) ? 0 : 1),
  });
}

/** Reveal one hidden letter. Costs points, not a life. */
export function hint(state: GameState, rng: Rng): GameState {
  if (state.status !== 'playing' || state.hints <= 0) return state;
  const hidden = [...new Set([...state.word].filter((l) => !state.guessed.includes(l)))];
  if (hidden.length === 0) return state;
  const next = {
    ...state,
    hints: state.hints - 1,
    guessed: [...state.guessed, rng.pick(hidden)],
    score: Math.max(0, state.score - CONFIG.hintCost),
  };
  return conclude(next);
}

/** Move on after a won or lost round; the run is over when it cannot continue. */
export function advance(state: GameState, rng: Rng): GameState {
  if (state.status !== 'won' && state.status !== 'lost') return state;
  const lostEndless = state.status === 'lost' && !isDaily(state.mode);
  const next = state.round + 1;
  if (lostEndless || next >= totalRounds(state.mode)) return { ...state, status: 'over' };
  return roundState(state, next, wordFor(state.mode, rng, next));
}

/** A new endless run that begins at `level` (round `level - 1`). */
export const atLevel = (state: GameState, level: number, rng: Rng): GameState =>
  level <= 1 ? state : roundState(state, level - 1, wordFor(state.mode, rng, level - 1));
