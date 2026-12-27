import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { QuickMinState } from '../src/logic/game-state';

describe('QuickMinState machine', () => {
  it('initializes round with cards and zero score', () => {
    const rng = createRng('state-test-seed');
    const state = new QuickMinState('rush', rng);

    expect(state.score).toBe(0);
    expect(state.streak).toBe(0);
    expect(state.multiplier).toBe(1);
    expect(state.cards.length).toBe(4);
    expect(state.status).toBe('playing');
  });

  it('awards points and advances streak on lowest card pick', () => {
    const rng = createRng('state-test-seed-2');
    const state = new QuickMinState('rush', rng);

    const lowestCard = state.cards.find((c) => c.isLowest)!;
    const res = state.pick(lowestCard.id);

    expect(res).not.toBeNull();
    expect(res!.correct).toBe(true);
    expect(state.streak).toBe(1);
    expect(state.score).toBeGreaterThan(0);
    expect(state.status).toBe('revealing');
  });

  it('resets streak and docks life on wrong pick in survival', () => {
    const rng = createRng('survival-test-seed');
    const state = new QuickMinState('survival', rng);

    const wrongCard = state.cards.find((c) => !c.isLowest)!;
    const res = state.pick(wrongCard.id);

    expect(res).not.toBeNull();
    expect(res!.correct).toBe(false);
    expect(state.streak).toBe(0);
    expect(state.lives).toBe(2);
    expect(state.status).toBe('revealing');
  });

  it('triggers game over when all survival lives are lost', () => {
    const rng = createRng('survival-lose-seed');
    const state = new QuickMinState('survival', rng);

    state.lives = 1;
    const wrongCard = state.cards.find((c) => !c.isLowest)!;
    state.pick(wrongCard.id);

    expect(state.lives).toBe(0);
    expect(state.status).toBe('over');
  });

  it('triggers game over when rush time runs out', () => {
    const rng = createRng('rush-time-seed');
    const state = new QuickMinState('rush', rng);

    state.timeLeftMs = 100;
    const over = state.tick(200);

    expect(over).toBe(true);
    expect(state.status).toBe('over');
  });
});

describe('lives modes', () => {
  it('starts Survival with the lives it is given', () => {
    const rng = createRng('lives');
    expect(new QuickMinState('survival', rng).lives).toBe(3);
    expect(new QuickMinState('survival', rng, 1).lives).toBe(1);
    expect(new QuickMinState('survival', rng, 5).maxLives).toBe(5);
  });
});
