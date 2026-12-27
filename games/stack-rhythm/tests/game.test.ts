import { describe, it, expect } from 'vitest';
import createGame, { manifest } from '../src/index';

describe('Stack Rhythm - Game Module', () => {
  it('exports valid manifest', () => {
    expect(manifest.id).toBe('stack-rhythm');
    expect(manifest.name).toBe('Stack Rhythm');
    expect(manifest.modes.length).toBeGreaterThanOrEqual(2);
  });

  it('instantiates game class correctly', () => {
    const game = createGame();
    expect(game).toBeDefined();
    expect(typeof game.mount).toBe('function');
    expect(typeof game.start).toBe('function');
    expect(typeof game.destroy).toBe('function');
  });
});
