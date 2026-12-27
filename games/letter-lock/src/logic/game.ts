import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { isValidGuess, pickAnswer } from './words';

export type Mark = 'correct' | 'present' | 'absent';
export type Status = 'playing' | 'won' | 'lost';
export type Problem = 'short' | 'unknown' | 'repeat';

export interface GameState {
  mode: string;
  seed: string;
  round: number;
  answer: string;
  guesses: string[];
  current: string;
  status: Status;
  score: number;
  streak: number;
  solved: number;
}

/**
 * Mark each letter. Greens first, then yellows limited by how many of that letter the answer still has
 * unmatched, so a repeated letter is never marked more times than it appears.
 */
export function evaluate(guess: string, answer: string): Mark[] {
  const marks: Mark[] = Array.from({ length: guess.length }, () => 'absent');
  const left: Record<string, number> = {};
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'correct';
    else left[answer[i] as string] = (left[answer[i] as string] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    const ch = guess[i] as string;
    if (marks[i] === 'correct' || (left[ch] ?? 0) <= 0) continue;
    marks[i] = 'present';
    left[ch] = (left[ch] ?? 0) - 1;
  }
  return marks;
}

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  return {
    mode,
    seed,
    round: 0,
    answer: pickAnswer(rng, 0),
    guesses: [],
    current: '',
    status: 'playing',
    score: 0,
    streak: 0,
    solved: 0,
  };
}

export function typeLetter(state: GameState, letter: string): GameState {
  const ch = letter.toUpperCase();
  if (state.status !== 'playing' || !/^[A-Z]$/.test(ch) || state.current.length >= CONFIG.length)
    return state;
  return { ...state, current: state.current + ch };
}

export function erase(state: GameState): GameState {
  if (state.status !== 'playing' || state.current.length === 0) return state;
  return { ...state, current: state.current.slice(0, -1) };
}

export const roundScore = (guessesUsed: number, streak: number): number =>
  CONFIG.baseScore +
  (CONFIG.maxGuesses - guessesUsed) * CONFIG.perGuessLeft +
  streak * CONFIG.perStreak;

/** Submit the typed word; a problem is returned instead when it is not allowed. */
export function submit(state: GameState): { state: GameState; problem?: Problem } {
  if (state.status !== 'playing') return { state };
  if (state.current.length < CONFIG.length) return { state, problem: 'short' };
  if (!isValidGuess(state.current)) return { state, problem: 'unknown' };
  if (state.guesses.includes(state.current)) return { state, problem: 'repeat' };
  const guesses = [...state.guesses, state.current];
  const base = { ...state, guesses, current: '' };
  if (state.current === state.answer) {
    const gained = roundScore(guesses.length, state.streak);
    return {
      state: {
        ...base,
        status: 'won',
        score: state.score + gained,
        streak: state.streak + 1,
        solved: state.solved + 1,
      },
    };
  }
  if (guesses.length >= CONFIG.maxGuesses) return { state: { ...base, status: 'lost', streak: 0 } };
  return { state: base };
}

/** Streak mode: after a solved word, start a fresh one. */
export function nextRound(state: GameState, rng: Rng): GameState {
  if (state.status !== 'won' || state.mode === 'daily') return state;
  const round = state.round + 1;
  return {
    ...state,
    round,
    answer: pickAnswer(rng, round),
    guesses: [],
    current: '',
    status: 'playing',
  };
}

/** Best known mark for each letter on the keyboard: green beats yellow beats grey. */
export function keyMarks(state: GameState): Record<string, Mark> {
  const rank: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };
  const out: Record<string, Mark> = {};
  for (const guess of state.guesses) {
    evaluate(guess, state.answer).forEach((mark, i) => {
      const ch = guess[i] as string;
      const old = out[ch];
      if (!old || rank[mark] > rank[old]) out[ch] = mark;
    });
  }
  return out;
}

export const isOver = (state: GameState): boolean =>
  state.status === 'lost' || (state.status === 'won' && state.mode === 'daily');
