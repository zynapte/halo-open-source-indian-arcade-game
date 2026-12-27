import GUESSES from '../../assets/guesses.json';
import type { Rng } from '@halo/game-sdk';
import ANSWER_LIST from '../../assets/answers.json';

const ANSWERS = ANSWER_LIST as string[];

const VALID = new Set<string>(GUESSES as string[]);

export const isAnswer = (word: string): boolean => ANSWERS.includes(word);

export const isValidGuess = (word: string): boolean => VALID.has(word.toUpperCase());

/** The answer for a round, from that round's own random fork so it never depends on earlier rounds. */
export function pickAnswer(rng: Rng, round: number): string {
  const index = rng.fork(`round-${round}`).int(0, ANSWERS.length - 1);
  return ANSWERS[index] ?? 'ABOUT';
}
