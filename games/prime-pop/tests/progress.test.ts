import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { popSelection, spawnIntervalMs, toggleTile } from '../src/logic/game';
import { levelOf, levelProgress } from '../src/logic/progress';
import { idOf, stateWith } from './helpers';

const BOTTOM = CONFIG.rows - 1;

function pop(rows: string[], cols: number[], over = {}) {
  let state = stateWith(rows, over);
  for (const col of cols) state = toggleTile(state, idOf(state, BOTTOM, col));
  return popSelection(state);
}

describe('levels and speed', () => {
  it('starts on level 1 and moves up every batch of primes', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(CONFIG.primesPerLevel - 1)).toBe(1);
    expect(levelOf(CONFIG.primesPerLevel)).toBe(2);
    expect(levelProgress(CONFIG.primesPerLevel / 2)).toBeCloseTo(0.5);
  });

  it('level 1 is slow and every level is faster than the one before', () => {
    const at = (level: number) =>
      spawnIntervalMs({ mode: 'classic', primesPopped: (level - 1) * CONFIG.primesPerLevel });
    expect(at(1)).toBe(CONFIG.startSpawnMs);
    expect(at(1)).toBeGreaterThanOrEqual(8000);
    for (let level = 2; level <= 14; level += 1) expect(at(level)).toBeLessThan(at(level - 1));
    expect(at(40)).toBe(CONFIG.minSpawnMs);
  });

  it('the Blitz clock also speeds up with level but stays quicker than classic at the start', () => {
    const blitz = (n: number) => spawnIntervalMs({ mode: 'timed', primesPopped: n });
    expect(blitz(0)).toBeLessThan(CONFIG.startSpawnMs);
    expect(blitz(CONFIG.primesPerLevel * 3)).toBeLessThan(blitz(0));
  });
});

describe('rewards', () => {
  it('pays a level-up bonus, a breather and a hint when the level changes', () => {
    const out = pop(['9....', '23...'], [0, 1], {
      primesPopped: CONFIG.primesPerLevel - 1,
      hints: 0,
      spawnMs: 1000,
    });
    const up = out.events.find((e) => e.type === 'levelUp');
    expect(up).toMatchObject({ level: 2, bonus: 2 * CONFIG.levelUpBonus });
    expect(out.state.hints).toBe(1);
    expect(out.state.spawnMs).toBe(1000 + CONFIG.levelUpReliefMs);
  });

  it('pays once for each collection prime and then not again', () => {
    const first = pop(['9....', '23...'], [0, 1]);
    expect(first.events).toContainEqual({
      type: 'newPrime',
      prime: 5,
      bonus: CONFIG.newPrimeBonus,
    });
    expect(first.state.discovered).toEqual([5]);
    const again = pop(['9....', '23...'], [0, 1], { discovered: [5] });
    expect(again.events.some((e) => e.type === 'newPrime')).toBe(false);
  });

  it('completes the collection with a big bonus', () => {
    const others = CONFIG.collection.filter((p) => p !== 5);
    const out = pop(['9....', '23...'], [0, 1], { discovered: others });
    expect(out.events).toContainEqual({ type: 'collection', bonus: CONFIG.collectionBonus });
  });

  it('pays combo milestones with a short breather', () => {
    const out = pop(['9....', '23...'], [0, 1], {
      combo: CONFIG.comboMilestones[0]! - 1,
      comboMs: 1000,
      discovered: [5],
      spawnMs: 1000,
    });
    const hit = out.events.find((e) => e.type === 'milestone');
    expect(hit).toMatchObject({ combo: CONFIG.comboMilestones[0] });
    expect(out.state.spawnMs).toBe(1000 + CONFIG.milestoneReliefMs);
  });

  it('clearing the board pays a bonus and brings the next row quickly', () => {
    const out = pop(['23'], [0, 1], { spawnMs: 5000, discovered: [5] });
    expect(out.events).toContainEqual({ type: 'clear', bonus: CONFIG.clearBonus });
    expect(out.state.tiles).toHaveLength(0);
    expect(out.state.spawnMs).toBeLessThanOrEqual(CONFIG.clearRespawnMs);
  });
});
