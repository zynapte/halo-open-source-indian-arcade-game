import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { stepMarbles, type Hit, type Marble } from '../src/logic/physics';
import { Stage } from '../src/view/stage';

const marble = (over: Partial<Marble>): Marble => ({
  id: 1,
  x: 50,
  y: 50,
  vx: 0,
  vy: 0,
  kind: 'target',
  ...over,
});

describe('collision hits', () => {
  it('reports a marble-on-marble hit with its strength and position', () => {
    const hits: Hit[] = [];
    const r = CONFIG.marbleRadius;
    const a = marble({ id: 1, x: 40, vx: 100 });
    const b = marble({ id: 2, x: 40 + r * 2 - 0.2 });
    stepMarbles([a, b], 0.001, hits);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.wall).toBe(false);
    expect(hits[0]?.strength).toBeGreaterThan(0.3);
    expect(hits[0]?.x).toBeCloseTo(40 + r, 0);
  });

  it('reports wall bumps but ignores slow touches and stays silent with no listener', () => {
    const hits: Hit[] = [];
    stepMarbles([marble({ x: 2, vx: -120 })], 0.01, hits);
    expect(hits.some((h) => h.wall)).toBe(true);
    const slow: Hit[] = [];
    stepMarbles([marble({ x: 2, vx: -5 })], 0.01, slow);
    expect(slow).toHaveLength(0);
    expect(() => stepMarbles([marble({ x: 2, vx: -120 })], 0.01)).not.toThrow();
  });
});

describe('Stage', () => {
  it('rolls a marble: its surface turns as it travels and stays put when still', () => {
    const stage = new Stage();
    const m = marble({});
    stage.sync([m]);
    const before = [...stage.orientation(1)];
    stage.sync([m]);
    expect([...stage.orientation(1)]).toEqual(before);
    m.x += 6;
    stage.sync([m]);
    expect([...stage.orientation(1)]).not.toEqual(before);
  });

  it('forgets marbles that left and lets a knocked-out marble keep its spin', () => {
    const stage = new Stage();
    const m = marble({ x: 70, vx: 50 });
    stage.sync([m]);
    m.x += 3;
    stage.sync([m]);
    const spin = [...stage.orientation(1)];
    stage.knockOut(m);
    stage.sync([]);
    expect([...stage.orientation(1)]).not.toEqual(spin);
    expect(() => stage.update(16, [])).not.toThrow();
  });
});
