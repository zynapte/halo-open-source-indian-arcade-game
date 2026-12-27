import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { advance, createGame, guess, hint, isSolved, masked, wordOrder } from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { WORDS } from '../src/logic/words';

const rng = (seed = 'h') => createRng(seed);
const fresh = (mode = 'endless', word = 'MANGO') => ({
  ...createGame(mode, 's', rng()),
  word,
  category: 'Fruits',
});

describe('words', () => {
  it('only contains uppercase A-Z words, with no duplicates', () => {
    const all = Object.values(WORDS).flat();
    all.forEach((w) => expect(w).toMatch(/^[A-Z]{3,}$/));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(100);
  });

  it('orders every word once, the same way for the same seed', () => {
    const a = wordOrder(rng('d'));
    expect(a).toEqual(wordOrder(rng('d')));
    expect(a).not.toEqual(wordOrder(rng('e')));
    expect(new Set(a.map((e) => e.word)).size).toBe(a.length);
  });
});

describe('guessing', () => {
  it('reveals matches and counts misses', () => {
    let s = guess(fresh(), 'm');
    expect(masked(s).join('')).toBe('M____');
    s = guess(s, 'z');
    expect(s.wrong).toBe(1);
  });

  it('ignores repeats, non-letters and guesses after the round ends', () => {
    const once = guess(fresh(), 'z');
    expect(guess(once, 'Z')).toBe(once);
    expect(guess(once, '1')).toBe(once);
    expect(guess({ ...once, status: 'lost' }, 'a').guessed).toEqual(once.guessed);
  });

  it('wins when every letter is found and scores letters, lives and streak', () => {
    let s = fresh();
    for (const l of 'MANGO') s = guess(s, l);
    expect(isSolved(s)).toBe(true);
    expect(s.status).toBe('won');
    expect(s.score).toBe(5 * 10 + 6 * 20);
    expect(s.streak).toBe(1);
  });

  it('loses after the maximum wrong guesses', () => {
    let s = fresh();
    for (const l of 'BCDEFH'.slice(0, CONFIG.maxWrong)) s = guess(s, l);
    expect(s.status).toBe('lost');
    expect(s.streak).toBe(0);
  });
});

describe('hints and rounds', () => {
  it('a hint reveals a hidden letter, costs points and uses a charge', () => {
    const s = hint({ ...fresh(), score: 100 }, rng());
    expect(s.guessed).toHaveLength(1);
    expect('MANGO').toContain(s.guessed[0]);
    expect(s.score).toBe(100 - CONFIG.hintCost);
    expect(s.hints).toBe(CONFIG.hintsPerRun - 1);
    expect(hint({ ...fresh(), hints: 0 }, rng()).guessed).toEqual([]);
  });

  it('endless ends on a lost word; a won word moves to a new one', () => {
    const lost = { ...fresh(), status: 'lost' as const };
    expect(advance(lost, rng()).status).toBe('over');
    let won = fresh();
    for (const l of 'MANGO') won = guess(won, l);
    const next = advance(won, rng());
    expect(next.status).toBe('playing');
    expect(next.round).toBe(1);
    expect(next.score).toBe(won.score);
  });

  it('daily runs five words even after a loss, then ends', () => {
    let s = createGame('daily', 's', rng());
    for (let i = 0; i < CONFIG.dailyRounds - 1; i++) {
      s = advance({ ...s, status: 'lost' }, rng());
      expect(s.status).toBe('playing');
    }
    expect(advance({ ...s, status: 'lost' }, rng()).status).toBe('over');
  });
});

describe('persistence', () => {
  it('round-trips and rejects corrupt data', () => {
    const s = guess(fresh(), 'm');
    expect(restoreRun(JSON.parse(JSON.stringify(serializeRun(s))))?.guessed).toEqual(['M']);
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, word: 'ab1' } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, wrong: 99 } })).toBeNull();
  });
});

describe('lives modes', () => {
  it('allows the mistakes of the mode', () => {
    expect(createGame('endless', 'x', rng()).maxWrong).toBe(CONFIG.maxWrong);
    expect(createGame('endless', 'x', rng(), 'hardcore').maxWrong).toBe(1);
    expect(createGame('endless', 'x', rng(), 'relaxed').maxWrong).toBe(CONFIG.maxWrong + 2);
  });
  it('loses a Hardcore round on the first wrong letter', () => {
    const s = createGame('endless', 'x', rng(), 'hardcore');
    const wrongLetter = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(
      (l) => !s.word.includes(l),
    ) as string;
    expect(guess(s, wrongLetter).status).toBe('lost');
  });
  it('reads a save from before lives modes as Standard', () => {
    const { maxWrong: _m, ...old } = createGame('endless', 'x', rng());
    const restored = restoreRun({ version: 1, state: old } as never);
    expect(restored?.maxWrong).toBe(CONFIG.maxWrong);
  });
});
