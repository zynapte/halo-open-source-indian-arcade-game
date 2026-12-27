import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import ANSWERS from '../assets/answers.json';
import {
  createGame,
  erase,
  evaluate,
  isOver,
  keyMarks,
  nextRound,
  roundScore,
  submit,
  typeLetter,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { isValidGuess, pickAnswer } from '../src/logic/words';

const rng = (s = 'w') => createRng(s);
const game = (over: Partial<GameState> = {}): GameState => ({
  ...createGame('classic', 's', rng()),
  answer: 'CRANE',
  ...over,
});
const type = (s: GameState, word: string): GameState => [...word].reduce(typeLetter, s);

describe('evaluate', () => {
  it('marks greens, yellows and greys', () => {
    expect(evaluate('CRANE', 'CRANE')).toEqual(Array(5).fill('correct'));
    expect(evaluate('NACRE', 'CRANE')).toEqual([
      'present',
      'present',
      'present',
      'present',
      'correct',
    ]);
    expect(evaluate('MOUSY', 'CRANE')).toEqual(Array(5).fill('absent'));
  });

  it('never marks a repeated letter more often than the answer has it', () => {
    expect(evaluate('SPEED', 'ABIDE')).toEqual([
      'absent',
      'absent',
      'present',
      'absent',
      'present',
    ]);
    expect(evaluate('LLAMA', 'ALLOY')).toEqual([
      'present',
      'correct',
      'present',
      'absent',
      'absent',
    ]);
    expect(evaluate('GEESE', 'THESE')).toEqual([
      'absent',
      'absent',
      'correct',
      'correct',
      'correct',
    ]);
  });

  it('a green takes the letter before an earlier yellow can', () => {
    expect(evaluate('EERIE', 'CRANE')).toEqual([
      'absent',
      'absent',
      'present',
      'absent',
      'correct',
    ]);
  });
});

describe('words', () => {
  it('every answer is a valid guess of five letters', () => {
    expect(ANSWERS.length).toBeGreaterThan(300);
    expect(ANSWERS.every((w) => /^[A-Z]{5}$/.test(w) && isValidGuess(w))).toBe(true);
    expect(isValidGuess('crane')).toBe(true);
    expect(isValidGuess('QQQQQ')).toBe(false);
  });

  it('answers are fixed per seed and round', () => {
    expect(pickAnswer(rng('a'), 0)).toBe(pickAnswer(rng('a'), 0));
    const set = new Set(Array.from({ length: 30 }, (_, r) => pickAnswer(rng('a'), r)));
    expect(set.size).toBeGreaterThan(15);
  });
});

describe('typing', () => {
  it('adds letters up to five, ignores non-letters, and erases', () => {
    let s = type(game(), 'cr1ane!x');
    expect(s.current).toBe('CRANE');
    s = erase(s);
    expect(s.current).toBe('CRAN');
    expect(erase(game())).toEqual(game());
  });
});

describe('submit', () => {
  it('rejects short, unknown and repeated guesses without using a turn', () => {
    expect(submit(type(game(), 'CRA')).problem).toBe('short');
    expect(submit(type(game(), 'QQQQQ')).problem).toBe('unknown');
    const once = submit(type(game(), 'ABOUT')).state;
    expect(once.guesses).toEqual(['ABOUT']);
    expect(submit(type(once, 'ABOUT')).problem).toBe('repeat');
  });

  it('solving scores more the sooner it happens and builds a streak', () => {
    const first = submit(type(game(), 'CRANE')).state;
    expect(first.status).toBe('won');
    expect(first.score).toBe(roundScore(1, 0));
    expect(roundScore(1, 0)).toBeGreaterThan(roundScore(6, 0));
    expect(roundScore(3, 2)).toBeGreaterThan(roundScore(3, 0));
    expect(first.streak).toBe(1);
  });

  it('six wrong guesses lose and reset the streak', () => {
    let s = game({ streak: 3 });
    for (const w of ['ABOUT', 'ABOVE', 'ACTOR', 'ADMIT', 'ADOPT', 'ADULT'])
      s = submit(type(s, w)).state;
    expect(s.status).toBe('lost');
    expect(s.streak).toBe(0);
    expect(isOver(s)).toBe(true);
    expect(typeLetter(s, 'A')).toBe(s);
  });
});

describe('rounds and keyboard', () => {
  it('streak mode continues after a win; daily ends', () => {
    const won = submit(type(game(), 'CRANE')).state;
    expect(isOver(won)).toBe(false);
    const next = nextRound(won, rng());
    expect(next.round).toBe(1);
    expect(next.guesses).toEqual([]);
    expect(next.status).toBe('playing');
    expect(next.score).toBe(won.score);
    const daily = submit(type(game({ mode: 'daily' }), 'CRANE')).state;
    expect(isOver(daily)).toBe(true);
    expect(nextRound(daily, rng())).toBe(daily);
  });

  it('keeps the best mark for each letter', () => {
    const s = submit(type(submit(type(game(), 'NACRE')).state, 'CRANE')).state;
    expect(keyMarks(s).C).toBe('correct');
    expect(keyMarks({ ...game(), guesses: ['MOUSY'] }).M).toBe('absent');
    expect(keyMarks({ ...game(), guesses: ['NACRE'] }).N).toBe('present');
  });
});

describe('persistence', () => {
  it('round-trips and rejects bad data', () => {
    const s = type(submit(type(game(), 'ABOUT')).state, 'CR');
    const back = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))));
    expect(back?.guesses).toEqual(['ABOUT']);
    expect(back?.current).toBe('CR');
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, status: 'won' } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, answer: 'ZZZZZ' } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, guesses: ['abc'] } })).toBeNull();
  });
});
