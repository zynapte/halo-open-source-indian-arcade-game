import { describe, it, expect } from 'vitest';
import { initSandboxState, updateSandboxState, isGameOver } from '../src/logic/state';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';

describe('Sandbox Logic', () => {
  it('initializes state deterministically based on seed', () => {
    const rng1 = createRng('seed-1');
    const state1 = initSandboxState(390, 844, rng1);

    const rng2 = createRng('seed-1');
    const state2 = initSandboxState(390, 844, rng2);

    expect(state1.ball.vx).toBeCloseTo(state2.ball.vx);
    expect(state1.ball.vy).toBeCloseTo(state2.ball.vy);
  });

  it('bounces ball off boundaries', () => {
    const rng = createRng('bounce');
    const state = initSandboxState(100, 100, rng);
    state.ball.x = 90;
    state.ball.vx = 200; // moving right fast

    const updated = updateSandboxState(state, 100, 100, 100);
    expect(updated.ball.vx).toBeLessThan(0); // bounced
  });

  it('detects game over when max score is reached', () => {
    const rng = createRng('gameover');
    const state = initSandboxState(100, 100, rng);
    state.score = CONFIG.maxScore;
    expect(isGameOver(state)).toBe(true);
  });
});
