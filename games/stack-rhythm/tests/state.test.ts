import { describe, it, expect } from 'vitest';
import { GameState } from '../src/logic/state';

describe('Stack Rhythm - GameState', () => {
  const dummyRng = () => 0.25;

  it('initializes with base block and active block', () => {
    const state = new GameState('endless', dummyRng);
    expect(state.stack.length).toBe(1);
    expect(state.activeBlock).not.toBeNull();
    expect(state.score).toBe(0);
    expect(state.gameOver).toBe(false);
  });

  it('updates active block position during tick', () => {
    const state = new GameState('endless', dummyRng);
    const startX = state.activeBlock!.x;
    state.update(0.1);
    expect(state.activeBlock!.x).not.toBe(startX);
  });

  it('increments score and combo on perfect drop', () => {
    const state = new GameState('endless', dummyRng);
    state.activeBlock!.x = state.stack[0]!.x; // Force perfect alignment
    const res = state.drop();
    expect(res.perfect).toBe(true);
    expect(state.stack.length).toBe(2);
    expect(state.combo).toBe(1);
    expect(state.score).toBeGreaterThan(0);
  });

  it('triggers game over on complete miss', () => {
    const state = new GameState('endless', dummyRng);
    state.activeBlock!.x = 9999; // Force complete miss
    const res = state.drop();
    expect(res.missed).toBe(true);
    expect(state.gameOver).toBe(true);
  });

  it('serializes and restores correctly', () => {
    const state = new GameState('endless', dummyRng);
    state.score = 250;
    state.combo = 3;
    const saved = state.serialize();

    const restored = new GameState('endless', dummyRng);
    restored.restore(saved);
    expect(restored.score).toBe(250);
    expect(restored.combo).toBe(3);
  });
});
