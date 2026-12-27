import { expect, it } from 'vitest';
import { QuickMinGame } from '../src/quick-min-game';

interface Internals {
  mode: string;
  ladder: { reach(level: number): void };
  state: { round: number; lastPickResult: { correct: boolean } | null };
  trackLevel(): void;
}

it('unlocks a level only for a correct pick', () => {
  const reached: number[] = [];
  const game = new QuickMinGame() as unknown as Internals;
  game.mode = 'survival';
  game.ladder = { reach: (level) => reached.push(level) };
  game.state = { round: 1, lastPickResult: { correct: false } };
  game.trackLevel();
  game.state = { round: 2, lastPickResult: null };
  game.trackLevel();
  expect(reached).toEqual([]);
  game.state = { round: 2, lastPickResult: { correct: true } };
  game.trackLevel();
  expect(reached).toEqual([3]);
});
