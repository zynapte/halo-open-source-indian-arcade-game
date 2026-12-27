import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { cpuCharges, formation } from '../src/logic/defenders';
import {
  createGame,
  finalScore,
  nextRaid,
  raidPoints,
  resumeGame,
  roleFor,
  settle,
} from '../src/logic/match';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { cpuInput, step } from '../src/logic/raid';
import { touchAll } from '../src/logic/raider';
import type { GameState, Input } from '../src/logic/types';

const rng = (seed = 'kb') => createRng(seed);
const game = (over: Partial<GameState> = {}): GameState => ({
  ...createGame('classic', 's', rng()),
  ...over,
});
const idle: Input = { move: null, charge: [] };
const advance = (s: GameState, ms: number, input: Input = idle): GameState => {
  let out = s;
  for (let t = 0; t < ms && out.phase === 'raid'; t += 20) out = step(out, 20, input).state;
  return out;
};

describe('formation', () => {
  it('puts the requested defenders in their half, fixed per seed and raid', () => {
    const f = formation(rng('f'), 0, CONFIG.squad);
    expect(f).toHaveLength(CONFIG.squad);
    f.forEach((d) => expect(d.y).toBeLessThan(CONFIG.mid));
    expect(formation(rng('f'), 0, CONFIG.squad)).toEqual(f);
    expect(formation(rng('f'), 1, CONFIG.squad)).not.toEqual(f);
    expect(formation(rng('f'), 0, 4)).toHaveLength(4);
  });
});

describe('roles and rules', () => {
  it('alternates raiding and defending, starting with a raid for you', () => {
    expect([0, 1, 2, 3].map(roleFor)).toEqual(['raid', 'defend', 'raid', 'defend']);
  });

  it('scores touches on escape, a point for a tackle, two for a super tackle', () => {
    expect(raidPoints('escaped', 3, 7)).toEqual({ raider: 3, defence: 0 });
    expect(raidPoints('safe', 0, 7)).toEqual({ raider: 0, defence: 0 });
    expect(raidPoints('tackled', 2, 7)).toEqual({ raider: 0, defence: 1 });
    expect(raidPoints('timeout', 0, CONFIG.superTackleAt)).toEqual({ raider: 0, defence: 2 });
  });
});

describe('raid physics', () => {
  it('steers the raider and keeps it on court', () => {
    const s = advance(game(), 400, { move: { x: 0, y: -1 }, charge: [] });
    expect(s.raider.y).toBeLessThan(CONFIG.start.y);
    const far = advance(game(), 20000, { move: { x: -1, y: 0 }, charge: [] });
    expect(far.raider.x).toBeGreaterThanOrEqual(CONFIG.raiderRadius);
  });

  it('runs the breath down only inside the defenders half', () => {
    expect(advance(game(), 1000).chantMs).toBe(CONFIG.chantMs);
    const s = game({ raider: { x: 50, y: 60, vx: 0, vy: 0, staggerMs: 0 } });
    expect(advance(s, 1000).chantMs).toBeLessThan(CONFIG.chantMs);
  });

  it('touches every defender in reach at once and staggers the raider', () => {
    const base = game();
    const [a, b, c] = base.defenders;
    const at = { ...base.raider, x: 50, y: 40 };
    const defenders = [
      { ...a!, x: 48, y: 40 },
      { ...b!, x: 53, y: 41 },
      { ...c!, x: 90, y: 20 },
    ];
    const next = touchAll({ ...base, raider: at, defenders });
    expect(next.touches).toBe(2);
    expect(next.defenders.filter((d) => d.out).map((d) => d.id)).toEqual([a!.id, b!.id]);
    expect(next.raider.staggerMs).toBeGreaterThan(0);
    expect(touchAll(next).touches).toBe(2);
  });

  it('cannot touch from its own half', () => {
    const base = game();
    const d = { ...base.defenders[0]!, x: 50, y: CONFIG.mid - 2 };
    const s = touchAll({
      ...base,
      raider: { ...base.raider, x: 50, y: CONFIG.mid + 1 },
      defenders: [d],
    });
    expect(s.touches).toBe(0);
  });

  it('ends tackled once defenders hold on long enough', () => {
    const base = game();
    const d = { ...base.defenders[0]!, x: 50, y: 70, mode: 'charge' as const, ms: 500 };
    const s = game({
      raider: { x: 50, y: 70, vx: 0, vy: 0, staggerMs: 0 },
      defenders: [{ ...d, x: 52, y: 70 }],
      cooldownMs: 99999,
    });
    let out = { state: s, result: null as string | null };
    for (let t = 0; t < 2000 && !out.result; t += 20) out = step(out.state, 20, idle);
    expect(out.result).toBe('tackled');
  });

  it('ends escaped when the raider returns across the line after a touch', () => {
    const s = game({
      entered: true,
      touches: 2,
      raider: { x: 50, y: CONFIG.mid - 0.2, vx: 0, vy: 0, staggerMs: 0 },
      defenders: [],
    });
    expect(step(s, 100, { move: { x: 0, y: 1 }, charge: [] }).result).toBe('escaped');
    expect(step({ ...s, touches: 0 }, 100, { move: { x: 0, y: 1 }, charge: [] }).result).toBe(
      'safe',
    );
  });

  it('ends in a timeout when the breath runs out', () => {
    const s = game({
      entered: true,
      chantMs: 30,
      raider: { x: 50, y: 20, vx: 0, vy: 0, staggerMs: 0 },
      defenders: [],
    });
    const out = step(s, 100, idle);
    expect(out.result).toBe('timeout');
    expect(out.state.chantMs).toBe(0);
  });
});

describe('settling a raid', () => {
  it('turns touches into points, benches the defenders, and revives your players', () => {
    const base = game({ benched: { you: 2, cpu: 0 }, touches: 3 });
    const s = settle(base, 'escaped');
    expect(s.points).toEqual({ you: 3, cpu: 0 });
    expect(s.benched).toEqual({ you: 0, cpu: 3 });
    expect(s.phase).toBe('between');
    expect(s.log[0]).toMatchObject({ result: 'escaped', touches: 3, allOut: false });
  });

  it('discards touches when the raider is tackled, and benches him', () => {
    const base = game({ touches: 2, benched: { you: 0, cpu: 3 } });
    const s = settle(base, 'tackled');
    expect(s.points).toEqual({ you: 0, cpu: 1 });
    expect(s.benched).toEqual({ you: 1, cpu: 2 });
  });

  it('gives an all-out bonus and revives the whole team', () => {
    const base = game({ benched: { you: 0, cpu: 4 }, touches: 3 });
    const s = settle(base, 'escaped');
    expect(s.points.you).toBe(3 + CONFIG.allOutBonus);
    expect(s.benched.cpu).toBe(0);
    expect(s.log[0]?.allOut).toBe(true);
  });
});

describe('match flow', () => {
  it('moves to a defending raid with fewer defenders after players are benched', () => {
    const done = settle(game({ touches: 0 }), 'safe');
    const next = nextRaid({ ...done, benched: { you: 2, cpu: 0 } }, rng());
    expect(next.role).toBe('defend');
    expect(next.raid).toBe(1);
    expect(next.defenders).toHaveLength(CONFIG.squad - 2);
  });

  it('ends after the last raid', () => {
    const done = settle(game({ raid: CONFIG.raids - 1 }), 'safe');
    expect(nextRaid(done, rng()).phase).toBe('over');
  });

  it('scores your points, plus a win bonus and margin', () => {
    expect(finalScore({ you: 8, cpu: 5 })).toBe(
      80 + CONFIG.scores.win + 3 * CONFIG.scores.perMargin,
    );
    expect(finalScore({ you: 6, cpu: 6 })).toBe(60 + CONFIG.scores.draw);
    expect(finalScore({ you: 4, cpu: 9 })).toBe(40);
  });
});

describe('CPU', () => {
  it('only charges ready defenders when the raider is close, up to the cap', () => {
    const s = game({ raider: { x: 50, y: 30, vx: 0, vy: 0, staggerMs: 0 } });
    const ready = s.defenders.map((d) => ({ ...d, ms: CONFIG.reactionMs }));
    expect(cpuCharges(ready, s.raider, { raid: 0, touches: 0 })).toHaveLength(1);
    expect(cpuCharges(ready, s.raider, { raid: 8, touches: 0 }).length).toBeGreaterThan(1);
    expect(cpuCharges(s.defenders, { ...s.raider, y: 100 }, { raid: 0, touches: 0 })).toEqual([]);
  });

  it('plays a whole match against a simple raider/defender policy', () => {
    let s = createGame('classic', 'sim', rng('sim'));
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 200000) {
      if (s.phase === 'between') {
        s = nextRaid(s, rng('sim'));
        continue;
      }
      const human: Input =
        s.role === 'raid'
          ? { move: { x: 0, y: s.entered && s.touches > 0 ? 1 : -1 }, charge: [] }
          : { move: null, charge: s.defenders.filter((d) => d.mode === 'hold').map((d) => d.id) };
      const out = step(s, 50, cpuInput(s, human));
      s = out.result ? settle(out.state, out.result) : out.state;
    }
    expect(s.phase).toBe('over');
    expect(s.log).toHaveLength(CONFIG.raids);
    expect(s.points.you + s.points.cpu).toBeGreaterThan(0);
  });
});

describe('persistence', () => {
  it('round-trips between-raid progress and resumes the saved raid fresh', () => {
    const s = nextRaid(settle(game({ touches: 2 }), 'escaped'), rng());
    const saved = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))));
    expect(saved).not.toBeNull();
    const back = resumeGame(saved!, rng());
    expect(back.raid).toBe(1);
    expect(back.points).toEqual(s.points);
    expect(back.phase).toBe('raid');
  });

  it('rejects damaged saves', () => {
    const s = serializeRun(game());
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...s, raid: 99 })).toBeNull();
    expect(restoreRun({ ...s, benched: { you: 9, cpu: 0 } })).toBeNull();
    expect(restoreRun({ ...s, version: 1 as unknown as 2 })).toBeNull();
    expect(restoreRun({ ...s, log: [], raid: 3 })).toBeNull();
  });
});
