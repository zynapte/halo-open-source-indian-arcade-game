import { describe, expect, it } from 'vitest';
import type { Rng } from '@halo/game-sdk';
import { createInitialState, pickNewColor, stepGameState } from '../src/logic/game-state';
import { restoreSavedState, serializeState } from '../src/logic/persistence';

function makeMockRng(vals: number[]): Rng {
  let idx = 0;
  const next = () => vals[idx++ % vals.length] ?? 0.5;
  return {
    next,
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    chance: (p) => next() < p,
    pick: (items) => items[Math.floor(next() * items.length)]!,
    shuffle: (items) => [...items],
    fork: () => makeMockRng(vals),
  };
}

describe('game state logic', () => {
  it('initializes state with living player and obstacles', () => {
    const rng = makeMockRng([0.1, 0.2, 0.3]);
    const state = createInitialState(rng);
    expect(state.player.alive).toBe(true);
    expect(state.gameOver).toBe(false);
    expect(state.hasStarted).toBe(false);
    expect(state.obstacles.length).toBeGreaterThanOrEqual(5);
  });

  it('guarantees new color from color switcher is different from current color', () => {
    const rng = makeMockRng([0.1, 0.5, 0.9]);
    for (let c = 0; c < 4; c++) {
      const next = pickNewColor(c as 0 | 1 | 2 | 3, rng);
      expect(next).not.toBe(c);
    }
  });

  it('starts moving when player jumps', () => {
    const rng = makeMockRng([0.2]);
    const state = createInitialState(rng);
    const events = stepGameState(state, { wantsJump: true, dtMs: 16.66, viewH: 600 }, rng);
    expect(events.jumped).toBe(true);
    expect(state.hasStarted).toBe(true);
    expect(state.player.vy).toBeLessThan(0);
  });

  it('serializes and restores active state correctly', () => {
    const rng = makeMockRng([0.2]);
    const state = createInitialState(rng);
    stepGameState(state, { wantsJump: true, dtMs: 16.66, viewH: 600 }, rng);
    state.score = 250;
    state.starsCollected = 2;

    const saved = serializeState(state);
    expect(saved).not.toBeNull();

    const restored = createInitialState(rng);
    const ok = restoreSavedState(restored, saved);
    expect(ok).toBe(true);
    expect(restored.score).toBe(250);
    expect(restored.starsCollected).toBe(2);
    expect(restored.hasStarted).toBe(true);
  });
});
