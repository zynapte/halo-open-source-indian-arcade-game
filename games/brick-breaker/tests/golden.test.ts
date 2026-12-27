import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { advance, createGame, launchBalls } from '../src/logic/game';

/** Characterization: a fixed seed and input script must keep producing the same Standard run. */
function play(seed: string, steps: number) {
  const rng = createRng(seed);
  const state = createGame('campaign', seed, rng);
  launchBalls(state, rng);
  const events: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    const sway = Math.sin(i / 20) * 140 + 180;
    for (const e of advance(state, { targetX: sway, launchRequested: false, dtMs: 16 }, rng)) {
      events.push(e.type);
    }
  }
  return {
    score: state.score,
    lives: state.lives,
    status: state.status,
    bricks: state.bricks.length,
    balls: state.balls.length,
    eventCount: events.length,
    firstEvents: events.slice(0, 8),
  };
}

describe('brick-breaker golden run (Standard)', () => {
  it('is deterministic for the same seed', () => {
    expect(play('golden-a', 900)).toEqual(play('golden-a', 900));
  });

  it('matches the recorded Standard behaviour', () => {
    expect(play('golden-a', 900)).toMatchSnapshot();
  });
});
