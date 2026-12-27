import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { defaultRisk, expectedValue, newApplicant } from '../src/logic/applicants';
import { advance, createGame, decide, decideTime } from '../src/logic/game';
import type { Applicant, GameState } from '../src/logic/types';

const rng = (s = 't') => createRng(s);
const file = (over: Partial<Applicant> = {}): Applicant => ({
  name: 'Asha Rao',
  job: 0,
  income: 40,
  score: 820,
  debt: 10,
  years: 8,
  amount: 100,
  purpose: 0,
  fraud: false,
  ...over,
});
const withApplicant = (a: Applicant): GameState => {
  const s = createGame('classic', rng());
  s.applicant = a;
  return s;
};
const tick = (s: GameState, ms: number, r = rng()) => {
  const out = [];
  for (let left = ms; left > 0; left -= 100) out.push(...advance(s, Math.min(100, left), r));
  return out;
};

describe('applicants', () => {
  it('are identical for the same seed and different for another', () => {
    const deal = (seed: string) => {
      const r = rng(seed);
      return Array.from({ length: 6 }, (_, i) => newApplicant(i + 1, r)).map((a) => [
        a.name,
        a.score,
        a.amount,
      ]);
    };
    expect(deal('a')).toEqual(deal('a'));
    expect(deal('a')).not.toEqual(deal('b'));
  });

  it('keep every number in a sensible range', () => {
    const r = rng('range');
    for (let i = 1; i <= 60; i += 1) {
      const a = newApplicant(i % 24 || 1, r);
      expect(a.score).toBeGreaterThanOrEqual(300);
      expect(a.score).toBeLessThanOrEqual(900);
      expect(a.debt).toBeGreaterThanOrEqual(0);
      expect(a.amount).toBeGreaterThanOrEqual(5);
      expect(a.amount).toBeLessThanOrEqual(CONFIG.maxAmount);
    }
  });
});

describe('risk', () => {
  it('rises as the credit score falls and as debt and the loan grow', () => {
    expect(defaultRisk(file({ score: 400 }))).toBeGreaterThan(defaultRisk(file({ score: 800 })));
    expect(defaultRisk(file({ debt: 70 }))).toBeGreaterThan(defaultRisk(file({ debt: 10 })));
    expect(defaultRisk(file({ amount: 900 }))).toBeGreaterThan(defaultRisk(file({ amount: 100 })));
  });

  it('is certain for a fraud, and a strong file is worth approving while a weak one is not', () => {
    expect(defaultRisk(file({ fraud: true }))).toBe(1);
    expect(expectedValue(file())).toBeGreaterThan(0);
    expect(expectedValue(file({ score: 380, debt: 60 }))).toBeLessThan(0);
    expect(expectedValue(file({ fraud: true }))).toBeLessThan(0);
  });
});

describe('deciding', () => {
  it('rejecting never changes the vault, and rejecting a bad file is a good call', () => {
    const s = withApplicant(file({ score: 380, debt: 60 }));
    const events = decide(s, false, rng());
    expect(events[0]).toMatchObject({ type: 'decided' });
    expect(s.capital).toBe(CONFIG.capital);
    expect(s.outcome?.good).toBe(true);
    expect(s.correct).toBe(1);
  });

  it('approving a fraud always defaults and loses part of the loan', () => {
    const s = withApplicant(file({ fraud: true }));
    decide(s, true, rng());
    expect(s.outcome?.defaulted).toBe(true);
    expect(s.capital).toBe(CONFIG.capital - 100 * CONFIG.loss);
    expect(s.outcome?.good).toBe(false);
    expect(s.streak).toBe(0);
  });

  it('approving a very safe file usually repays with interest', () => {
    let repaid = 0;
    for (let i = 0; i < 40; i += 1) {
      const s = withApplicant(file({ score: 900, debt: 0, years: 15, amount: 50, income: 100 }));
      decide(s, true, rng(`r${i}`));
      if (!s.outcome?.defaulted) repaid += 1;
      expect(s.outcome?.good).toBe(true);
    }
    expect(repaid).toBeGreaterThan(30);
  });

  it('a streak of good calls pays a growing bonus, capped', () => {
    const s = withApplicant(file({ fraud: true }));
    const r = rng();
    for (let i = 0; i < 10; i += 1) {
      s.phase = 'decide';
      s.applicant = file({ fraud: true });
      decide(s, false, r);
    }
    expect(s.streak).toBe(10);
    expect(s.points).toBeLessThanOrEqual(
      10 * (CONFIG.goodPoints + CONFIG.maxStreakBonus * CONFIG.streakBonus),
    );
    expect(s.points).toBeGreaterThan(10 * CONFIG.goodPoints);
  });

  it('cannot decide twice on the same applicant', () => {
    const s = withApplicant(file());
    decide(s, false, rng());
    expect(decide(s, true, rng())).toEqual([]);
  });
});

describe('the shift', () => {
  it('a timeout counts as a rejection', () => {
    const s = withApplicant(file({ fraud: true }));
    const events = tick(s, CONFIG.decideMs + 200);
    expect(events[0]).toMatchObject({
      type: 'decided',
      outcome: { approved: false, timeout: true },
    });
  });

  it('moves on to the next applicant after the result, with a little less time each round', () => {
    const s = withApplicant(file());
    decide(s, false, rng());
    const events = tick(s, CONFIG.resultMs + 200);
    expect(events.map((e) => e.type)).toContain('next');
    expect(s.round).toBe(2);
    expect(decideTime(20)).toBeLessThan(decideTime(1));
    expect(decideTime(999)).toBe(CONFIG.minDecideMs);
  });

  it('ends after the last applicant, and stands still afterwards', () => {
    const s = withApplicant(file());
    s.round = CONFIG.rounds;
    decide(s, false, rng());
    const events = tick(s, CONFIG.resultMs + 200);
    expect(events.find((e) => e.type === 'over')).toMatchObject({ bankrupt: false });
    expect(s.alive).toBe(false);
    expect(advance(s, 100, rng())).toEqual([]);
  });

  it('ends early when the vault runs dry', () => {
    const s = withApplicant(file({ fraud: true, amount: 20000 }));
    decide(s, true, rng());
    const events = tick(s, CONFIG.resultMs + 200);
    expect(events.find((e) => e.type === 'over')).toMatchObject({ bankrupt: true });
  });
});
