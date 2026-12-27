import { describe, expect, it } from 'vitest';
import { createInitialState } from '../src/logic/carrom-state';
import { freshRun, packCarrom, unpackCarrom, type CarromRun } from '../src/snapshot';

const run = (patch: Partial<CarromRun['game']>) => ({
  mode: 'ai-hard',
  seed: 's',
  elapsedMs: 5,
  state: {
    game: { ...createInitialState('ai-hard'), ...patch },
    ratio: 0.3,
    viewSide: 'south' as const,
    angle: 0,
    pockets: [],
    noticeMs: 0,
  },
});

describe('resume', () => {
  it('keeps a shot that is still rolling', () => {
    const rolling = run({ phase: 'shooting' });
    rolling.state.game.striker.vx = 42;
    const json = JSON.stringify(packCarrom(rolling));
    expect(unpackCarrom(JSON.parse(json))).toEqual(rolling);
  });

  it('saves nothing before the first shot or after the game', () => {
    expect(packCarrom(run({}))).toBeNull();
    expect(packCarrom(run({ shots: 9, phase: 'game-over' }))).toBeNull();
  });

  it('drops broken data', () => {
    const broken = run({ shots: 1 });
    expect(unpackCarrom({ ...broken, state: { ...broken.state, game: {} } })).toBeNull();
    expect(unpackCarrom(null)).toBeNull();
  });
});

describe('daily', () => {
  it('lays out one solo board per day', () => {
    const { game } = freshRun('daily', 'mon');
    expect(game.mode).toBe('solo');
    expect(game.pieces).toEqual(freshRun('daily', 'mon').game.pieces);
    expect(game.pieces).not.toEqual(freshRun('daily', 'tue').game.pieces);
  });
});

describe('resume after the queen', () => {
  it('keeps who holds the queen and who still has to cover it', () => {
    const held = run({ shots: 4, queenHolder: 1, queenPendingTeam: 2 });
    expect(unpackCarrom(JSON.parse(JSON.stringify(packCarrom(held))))).toEqual(held);
  });
});
