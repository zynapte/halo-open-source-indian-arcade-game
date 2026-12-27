import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { advance, createGame, launchBalls } from '../src/logic/game';
import { manifest } from '../src/manifest';

describe('brick-breaker', () => {
  it('has valid manifest', () => {
    expect(manifest.id).toBe('brick-breaker');
    expect(manifest.name).toBe('Brick Breaker');
    expect(manifest.modes.length).toBeGreaterThan(0);
  });

  it('initializes game in ready status with ball attached to paddle', () => {
    const rng = createRng('test-init');
    const state = createGame('campaign', 'test-seed', rng);
    expect(state.status).toBe('ready');
    expect(state.lives).toBe(3);
    expect(state.score).toBe(0);
    expect(state.balls.length).toBe(1);
    expect(state.balls[0]?.attached).toBe(true);
    expect(state.bricks.length).toBeGreaterThan(10);
  });

  it('launches ball on launch request', () => {
    const rng = createRng('test-launch');
    const state = createGame('campaign', 'test-seed', rng);
    advance(state, { targetX: null, launchRequested: true, dtMs: 16 }, rng);
    expect(state.status).toBe('playing');
    expect(state.balls[0]?.attached).toBe(false);
    expect(state.balls[0]?.vy).toBeLessThan(0); // moving upward
  });

  it('steers paddle horizontally within bounds', () => {
    const rng = createRng('test-steer');
    const state = createGame('campaign', 'test-seed', rng);
    const initialX = state.paddle.x;
    advance(state, { targetX: initialX + 50, launchRequested: false, dtMs: 100 }, rng);
    expect(state.paddle.x).toBeGreaterThan(initialX);
  });

  it('deducts lives when all balls are lost', () => {
    const rng = createRng('test-lost');
    const state = createGame('campaign', 'test-seed', rng);
    launchBalls(state, rng);
    const b = state.balls[0];
    if (b) b.y = 800;
    const events = advance(state, { targetX: null, launchRequested: false, dtMs: 16 }, rng);
    expect(events.some((e) => e.type === 'ball_lost')).toBe(true);
    expect(state.lives).toBe(2);
    expect(state.status).toBe('ready'); // resets to ready with new attached ball
  });

  it('triggers game over when last life is lost', () => {
    const rng = createRng('test-over');
    const state = createGame('campaign', 'test-seed', rng);
    state.lives = 1;
    launchBalls(state, rng);
    const b = state.balls[0];
    if (b) b.y = 800;
    const events = advance(state, { targetX: null, launchRequested: false, dtMs: 16 }, rng);
    expect(state.lives).toBe(0);
    expect(state.status).toBe('game_over');
    expect(events.some((e) => e.type === 'game_over')).toBe(true);
  });

  it('clears level and advances to next level when all destructible bricks are cleared', () => {
    const rng = createRng('test-clear');
    const state = createGame('campaign', 'test-seed', rng);
    launchBalls(state, rng);
    // Destroy all bricks
    state.bricks.forEach((b) => {
      b.hp = 0;
    });
    const events = advance(state, { targetX: null, launchRequested: false, dtMs: 16 }, rng);
    expect(events.some((e) => e.type === 'level_cleared')).toBe(true);
    expect(state.levelIndex).toBe(1);
    expect(state.status).toBe('ready');
    expect(state.bricks.length).toBeGreaterThan(0);
  });
});

describe('brick-breaker lives modes', () => {
  const rng = () => createRng('modes');
  it('starts with the lives of the mode', () => {
    expect(createGame('campaign', 's', rng(), 1).lives).toBe(1);
    expect(createGame('campaign', 's', rng(), 5).lives).toBe(5);
  });
  it('keeps the Standard cap of 5 and gives other modes the same headroom', () => {
    expect(createGame('campaign', 's', rng()).maxLives).toBe(5);
    expect(createGame('campaign', 's', rng(), 1).maxLives).toBe(3);
  });
  it('declares the base lives in the manifest', () => {
    expect(manifest.lives).toEqual({ base: 3 });
  });
});
