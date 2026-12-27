import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import {
  conditionsFor,
  createGame,
  land,
  markerPos,
  nextAttempt,
  periodFor,
  swing,
  tick,
  tip,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import {
  airTime,
  apexHeight,
  flightAt,
  flightFor,
  heightAt,
  hitTime,
  meterPos,
  swingQuality,
  tipQuality,
  tipSpeed,
} from '../src/logic/physics';

const rng = (seed = 'gd') => createRng(seed);
const game = (over: Partial<GameState> = {}): GameState => ({
  ...createGame('classic', 's', rng()),
  ...over,
});
const atCentre = (state: GameState): GameState => ({
  ...state,
  meterMs: periodFor(state.attempt) / 4,
});

describe('physics', () => {
  it('the meter sweeps 0 to 1 to 0 and quality peaks in the middle', () => {
    expect(meterPos(0, 1000)).toBe(0);
    expect(meterPos(500, 1000)).toBe(1);
    expect(meterPos(1000, 1000)).toBe(0);
    expect(tipQuality(0.5)).toBe(1);
    expect(tipQuality(0)).toBe(0);
    expect(tipQuality(0.25)).toBeCloseTo(0.5);
  });

  it('a better tip throws the gilli higher and keeps it up longer', () => {
    expect(tipSpeed(1)).toBeGreaterThan(tipSpeed(0.3));
    expect(airTime(tipSpeed(1))).toBeGreaterThan(airTime(tipSpeed(0.3)));
    expect(apexHeight(10)).toBeCloseTo(100 / (2 * CONFIG.gravity));
    expect(heightAt(10, 0)).toBe(0);
    expect(heightAt(10, airTime(10))).toBeCloseTo(0, 5);
  });

  it('the hit moment is on the way down at the hitting height', () => {
    for (const q of [0.2, 0.6, 1]) {
      const vy0 = tipSpeed(q);
      const t = hitTime(vy0);
      expect(t).toBeGreaterThan(vy0 / CONFIG.gravity);
      expect(t).toBeLessThanOrEqual(airTime(vy0));
      expect(heightAt(vy0, t)).toBeCloseTo(Math.min(CONFIG.hitHeight, apexHeight(vy0) * 0.95), 1);
    }
  });

  it('swing quality is 1 on the beat and 0 outside the window', () => {
    expect(swingQuality(1, 1)).toBe(1);
    expect(swingQuality(1 + CONFIG.hitWindowS, 1)).toBeCloseTo(0, 6);
    expect(swingQuality(1 + CONFIG.hitWindowS * 2, 1)).toBe(0);
    expect(swingQuality(1.1, 1)).toBeGreaterThan(swingQuality(1.2, 1));
  });

  it('early swings fly higher and shorter-hanging than late ones; wind changes distance', () => {
    const early = flightFor({ swingT: 0.8, hitT: 1, quality: 0.8 }, 0);
    const late = flightFor({ swingT: 1.2, hitT: 1, quality: 0.8 }, 0);
    expect(early.angle).toBeGreaterThan(late.angle);
    expect(early.apex).toBeGreaterThan(late.apex);
    const tail = flightFor({ swingT: 1, hitT: 1, quality: 1 }, 4);
    const head = flightFor({ swingT: 1, hitT: 1, quality: 1 }, -4);
    expect(tail.distance).toBeGreaterThan(head.distance);
    expect(flightFor({ swingT: 1, hitT: 1, quality: 1 }, 0).distance).toBeGreaterThan(
      flightFor({ swingT: 1, hitT: 1, quality: 0.2 }, 0).distance,
    );
  });

  it('the flight path starts on the ground and lands at the distance', () => {
    const f = flightFor({ swingT: 1, hitT: 1, quality: 1 }, 0);
    expect(flightAt(f, 0)).toEqual({ x: 0, y: 0 });
    expect(flightAt(f, f.hangS).x).toBeCloseTo(f.distance);
    expect(flightAt(f, f.hangS / 2).y).toBeCloseTo(f.apex);
  });
});

describe('turns', () => {
  it('conditions are fixed per seed and attempt', () => {
    expect(conditionsFor(rng('w'), 1)).toEqual(conditionsFor(rng('w'), 1));
    expect(conditionsFor(rng('w'), 1)).not.toEqual(conditionsFor(rng('w'), 2));
    const c = conditionsFor(rng('w'), 0);
    expect(Math.abs(c.wind)).toBeLessThanOrEqual(CONFIG.windMax);
    expect(c.fielders[0]).toBeLessThan(c.fielders[1] as number);
  });

  it('a badly timed tip wastes the turn', () => {
    const s = tip({ ...game(), meterMs: 0 });
    expect(s.phase).toBe('result');
    expect(s.attempts[0]?.outcome).toBe('missed-tip');
    expect(s.score).toBe(0);
  });

  it('a clean tip puts the gilli in the air; tapping outside the air phase does nothing', () => {
    const s = tip(atCentre(game()));
    expect(s.phase).toBe('air');
    expect(s.tipQ).toBe(1);
    expect(s.vy0).toBeGreaterThan(0);
    expect(swing(game())).toEqual(game());
    expect(tip(s)).toBe(s);
  });

  it('letting the gilli drop untouched, or swinging far too early, is a miss', () => {
    const air = tip(atCentre(game()));
    expect(tick(air, airTime(air.vy0) * 1000 + 50).attempts[0]?.outcome).toBe('missed-swing');
    expect(swing({ ...air, airT: 0.01 }).attempts[0]?.outcome).toBe('missed-swing');
  });

  it('a well timed swing flies, then lands as a measured hit or a catch', () => {
    const air = tip(atCentre(game()));
    const swung = swing({ ...air, airT: hitTime(air.vy0) });
    expect(swung.phase).toBe('flight');
    expect(swung.swingQ).toBeCloseTo(1);
    const landed = land({ ...swung, fielders: [999, 999] });
    expect(landed.attempts[0]?.outcome).toBe('hit');
    expect(landed.attempts[0]?.lengths).toBeGreaterThan(0);
    expect(landed.attempts[0]?.perfect).toBe(true);
    expect(landed.score).toBe(landed.attempts[0]?.lengths);
    const d = swung.flight!.distance;
    const caught = land({ ...swung, fielders: [d + 1, 999] });
    expect(caught.attempts[0]?.outcome).toBe('caught');
    expect(caught.score).toBe(0);
  });

  it('plays a flight through the clock to a result', () => {
    const air = tip(atCentre(game()));
    let s = swing({ ...air, airT: hitTime(air.vy0) });
    for (let i = 0; i < 200 && s.phase === 'flight'; i++) s = tick(s, 100);
    expect(s.phase).toBe('result');
  });

  it('three attempts end the run, each after a result', () => {
    let s = game();
    for (let i = 0; i < CONFIG.attempts; i++) {
      s = tip({ ...s, meterMs: 0 });
      expect(s.phase).toBe('result');
      s = nextAttempt(s, rng());
    }
    expect(s.phase).toBe('over');
    expect(s.attempts).toHaveLength(CONFIG.attempts);
    expect(nextAttempt(game(), rng())).toEqual(game());
  });

  it('the meter marker follows the clock and gets faster each attempt', () => {
    expect(markerPos({ ...game(), meterMs: periodFor(0) / 2 })).toBe(1);
    expect(periodFor(2)).toBeLessThan(periodFor(0));
  });
});

describe('persistence', () => {
  it('resumes at the start of the next turn and rejects corrupt data', () => {
    const s = nextAttempt(tip({ ...game(), meterMs: 0 }), rng());
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))));
    expect(restored?.phase).toBe('tip');
    expect(restored?.attempts).toHaveLength(1);
    expect(restoreRun(null)).toBeNull();
    expect(
      restoreRun({
        version: 1,
        state: {
          ...s,
          attempts: Array(5).fill({ outcome: 'hit', distance: 1, lengths: 1, perfect: false }),
        },
      }),
    ).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, score: -1 } })).toBeNull();
  });
});
