import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import {
  advance,
  createGame,
  layoutTargets,
  nextLevel,
  shoot,
  shotPoints,
  shotsFor,
  targetsFor,
  type GameState,
} from '../src/logic/game';
import {
  isMoving,
  launchVelocity,
  outsideRing,
  speedOf,
  stepMarbles,
  type Marble,
} from '../src/logic/physics';

const rng = (seed = 'k') => createRng(seed);
const marble = (over: Partial<Marble> = {}): Marble => ({
  id: 1,
  x: 50,
  y: 50,
  vx: 0,
  vy: 0,
  kind: 'target',
  ...over,
});
const run = (marbles: Marble[], seconds: number) => {
  for (let t = 0; t < seconds; t += CONFIG.stepMs / 1000)
    stepMarbles(marbles, CONFIG.stepMs / 1000);
};

describe('physics', () => {
  it('friction slows a marble to a stop', () => {
    const m = marble({ vx: 80 });
    run([m], 8);
    expect(speedOf(m)).toBe(0);
    expect(m.x).toBeGreaterThan(50);
  });

  it('bounces off walls and stays inside the court', () => {
    const m = marble({ x: 90, vx: 150 });
    run([m], 3);
    expect(m.x).toBeLessThanOrEqual(CONFIG.width - CONFIG.marbleRadius);
    expect(m.x).toBeGreaterThanOrEqual(CONFIG.marbleRadius);
  });

  it('a head-on hit passes the speed to the marble that was at rest', () => {
    const a = marble({ id: 1, x: 40, y: 70, vx: 100 });
    const b = marble({ id: 2, x: 40 + CONFIG.marbleRadius * 2 + 0.5, y: 70 });
    run([a, b], 0.2);
    expect(b.vx).toBeGreaterThan(60);
    expect(a.vx).toBeLessThan(b.vx);
  });

  it('conserves momentum in a collision', () => {
    const a = marble({ id: 1, x: 30, y: 60, vx: 60, vy: 10 });
    const b = marble({ id: 2, x: 30 + CONFIG.marbleRadius * 1.8, y: 60 + 1 });
    const before = a.vx + b.vx;
    stepMarbles([a, b], 0.001);
    expect(a.vx + b.vx).toBeCloseTo(before, 0);
  });

  it('separates overlapping marbles', () => {
    const a = marble({ id: 1, x: 50, y: 50 });
    const b = marble({ id: 2, x: 51, y: 50 });
    stepMarbles([a, b], 0.001);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(CONFIG.marbleRadius * 2 - 0.01);
  });

  it('knows when a marble has left the ring and when anything moves', () => {
    expect(outsideRing(marble({ x: CONFIG.ring.x, y: CONFIG.ring.y }))).toBe(false);
    expect(
      outsideRing(marble({ x: CONFIG.ring.x + CONFIG.ring.radius + 1, y: CONFIG.ring.y })),
    ).toBe(true);
    expect(isMoving([marble()])).toBe(false);
    expect(isMoving([marble({ vx: 5 })])).toBe(true);
  });

  it('launches opposite to the pull, scaled and capped, ignoring tiny pulls', () => {
    const l = launchVelocity(0, 20)!;
    expect(l.vx).toBeCloseTo(0);
    expect(l.vy).toBeLessThan(0);
    expect(launchVelocity(0, 1000)!.power).toBe(1);
    expect(
      speedOf({ ...marble(), vx: launchVelocity(0, 1000)!.vx, vy: launchVelocity(0, 1000)!.vy }),
    ).toBeLessThanOrEqual(CONFIG.maxSpeed + 1e-6);
    expect(launchVelocity(1, 1)).toBeNull();
  });
});

describe('levels', () => {
  it('lays out the right number of non-overlapping targets inside the ring, fixed per seed', () => {
    const marbles = layoutTargets(rng('l'), 8);
    expect(marbles).toHaveLength(8);
    marbles.forEach((m) => expect(outsideRing(m)).toBe(false));
    for (let i = 0; i < marbles.length; i++) {
      for (let j = i + 1; j < marbles.length; j++) {
        expect(
          Math.hypot(marbles[i]!.x - marbles[j]!.x, marbles[i]!.y - marbles[j]!.y),
        ).toBeGreaterThanOrEqual(CONFIG.marbleRadius * 2);
      }
    }
    expect(layoutTargets(rng('l'), 8)).toEqual(marbles);
    expect(layoutTargets(rng('m'), 8)).not.toEqual(marbles);
  });

  it('targets grow with the level and are capped; shots are always playable', () => {
    expect(targetsFor(1)).toBe(CONFIG.startTargets);
    expect(targetsFor(99)).toBe(CONFIG.maxTargets);
    for (let level = 1; level < 12; level++) expect(shotsFor(level)).toBeGreaterThanOrEqual(3);
  });

  it('rewards multi-knockouts more than single ones', () => {
    expect(shotPoints(1, 1)).toBe(10);
    expect(shotPoints(1, 3)).toBe(60);
    expect(shotPoints(2, 2)).toBe(60);
    expect(shotPoints(1, 0)).toBe(0);
  });
});

describe('shots', () => {
  const play = (state: GameState, pull: { x: number; y: number }): GameState => {
    let s = shoot(state, pull);
    for (let i = 0; i < 400 && s.phase === 'rolling'; i++) s = advance(s, 50).state;
    return s;
  };

  it('uses a shot, rolls, and settles back to aiming with the shooter removed', () => {
    const start = createGame('classic', 's', rng());
    const s = play(start, { x: 0, y: 25 });
    expect(s.shotsLeft).toBe(start.shotsLeft - 1);
    expect(s.marbles.every((m) => m.kind === 'target')).toBe(true);
    expect(['aim', 'cleared', 'over']).toContain(s.phase);
  });

  it('ignores a tiny pull and shots while rolling', () => {
    const start = createGame('classic', 's', rng());
    expect(shoot(start, { x: 1, y: 1 })).toBe(start);
    const rolling = shoot(start, { x: 0, y: 20 });
    expect(shoot(rolling, { x: 0, y: 20 })).toBe(rolling);
  });

  it('a straight shot into the ring knocks marbles out and scores', () => {
    let best = 0;
    for (let seed = 0; seed < 25 && best === 0; seed++) {
      const start = createGame('classic', 's', rng(`aim${seed}`));
      const s = play(start, { x: (seed - 12) * 0.8, y: 32 });
      best = s.totalOut;
      if (best > 0) expect(s.score).toBeGreaterThan(0);
    }
    expect(best).toBeGreaterThan(0);
  });

  it('clearing the ring earns a bonus and moves on to a harder level', () => {
    const base = createGame('classic', 's', rng());
    const nearEmpty: GameState = {
      ...base,
      marbles: [
        {
          ...marble({ id: 5, x: CONFIG.ring.x + CONFIG.ring.radius - 1, y: CONFIG.ring.y, vx: 30 }),
        },
      ],
    };
    let s: GameState = { ...nearEmpty, phase: 'rolling', shotsLeft: 3 };
    for (let i = 0; i < 400 && s.phase === 'rolling'; i++) s = advance(s, 50).state;
    expect(s.phase).toBe('cleared');
    expect(s.score).toBeGreaterThanOrEqual(3 * CONFIG.clearBonusPerShot);
    const next = nextLevel(s, rng());
    expect(next.level).toBe(2);
    expect(next.marbles).toHaveLength(targetsFor(2));
    expect(next.phase).toBe('aim');
  });

  it('running out of shots ends the game', () => {
    const base = createGame('classic', 's', rng());
    let s: GameState = { ...base, shotsLeft: 1 };
    s = play(s, { x: 0, y: 4.2 });
    expect(['over', 'cleared']).toContain(s.phase);
  });
});

import { restoreRun, serializeRun } from '../src/logic/persistence';

describe('persistence', () => {
  it('round-trips at rest and rejects corrupt data', () => {
    const s = createGame('classic', 's', rng());
    const restored = restoreRun(
      JSON.parse(
        JSON.stringify(serializeRun({ ...s, marbles: s.marbles.map((m) => ({ ...m, vx: 9 })) })),
      ),
    );
    expect(restored?.marbles).toHaveLength(s.marbles.length);
    expect(restored?.marbles.every((m) => m.vx === 0)).toBe(true);
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, marbles: [] } })).toBeNull();
    expect(
      restoreRun({
        version: 1,
        state: { ...s, marbles: [{ id: 1, x: 999, y: 1, vx: 0, vy: 0, kind: 'target' }] },
      }),
    ).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, level: 0 } })).toBeNull();
  });
});
