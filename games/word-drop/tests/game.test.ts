import { describe, it, expect } from 'vitest';
import createGame, { manifest } from '../src/index';

describe('Word Drop - Game Module', () => {
  it('exports valid manifest', () => {
    expect(manifest.id).toBe('word-drop');
    expect(manifest.name).toBe('Word Drop');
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
