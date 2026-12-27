import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { createGame, onStrokeEnd, slice } from '../src/logic/game';
import { spawnWave } from '../src/logic/spawner';
import { manifest } from '../src/manifest';

describe('Prime Ninja - Game Flow', () => {
  it('has valid manifest', () => {
    expect(manifest.id).toBe('prime-ninja');
    expect(manifest.name).toBe('Prime Ninja');
    expect(manifest.modes.length).toBeGreaterThanOrEqual(2);
  });

  it('spawns targets in waves', () => {
    const state = createGame('classic', 'test-seed');
    const rng = createRng('test-wave-seed');

    expect(state.targets.length).toBe(0);
    spawnWave(state, { w: 400, bottom: 700 }, rng);
    expect(state.targets.length).toBeGreaterThanOrEqual(1);

    const first = state.targets[0]!;
    expect(first.y).toBeGreaterThan(600);
    expect(first.vy).toBeLessThan(0);
  });

  it('slicing prime awards score and advances combo', () => {
    const state = createGame('classic', 'test-seed');
    const rng = createRng('test-seed-slice');

    state.targets.push({
      id: 99,
      value: 7,
      kind: 'number',
      isPrime: true,
      isGolden: false,
      x: 200,
      y: 300,
      vx: 0,
      vy: -100,
      radius: 40,
      rotation: 0,
      vRot: 1,
      sliced: false,
      sliceAngle: 0,
      halves: null,
      peaked: false,
      penalized: false,
      gravity: 800,
    });

    const actions = slice(state, { x: 150, y: 300 }, { x: 250, y: 300 }, rng);
    expect(actions.length).toBe(1);
    expect(actions[0]!.type).toBe('prime');
    expect(state.score).toBe(10);
    expect(state.primesCut).toBe(1);
    expect(state.currentStrokePrimes).toBe(1);
    expect(state.targets[0]!.sliced).toBe(true);
  });

  it('slicing composite inflicts strike unless absorbed by shield', () => {
    const state = createGame('classic', 'test-seed');
    const rng = createRng('test-seed-composite');

    state.targets.push({
      id: 100,
      value: 15,
      kind: 'number',
      isPrime: false,
      isGolden: false,
      x: 200,
      y: 300,
      vx: 0,
      vy: -100,
      radius: 40,
      rotation: 0,
      vRot: 1,
      sliced: false,
      sliceAngle: 0,
      halves: null,
      peaked: false,
      penalized: false,
      gravity: 800,
    });

    const actions = slice(state, { x: 150, y: 300 }, { x: 250, y: 300 }, rng);
    expect(actions[0]!.type).toBe('composite');
    expect(state.strikes).toBe(1);

    // Test shield absorption
    state.shields = 1;
    state.targets.push({
      id: 101,
      value: 21,
      kind: 'number',
      isPrime: false,
      isGolden: false,
      x: 200,
      y: 300,
      vx: 0,
      vy: -100,
      radius: 40,
      rotation: 0,
      vRot: 1,
      sliced: false,
      sliceAngle: 0,
      halves: null,
      peaked: false,
      penalized: false,
      gravity: 800,
    });

    const actionShield = slice(state, { x: 150, y: 300 }, { x: 250, y: 300 }, rng);
    expect(actionShield[0]!.type).toBe('composite');
    expect(state.shields).toBe(0);
    expect(state.strikes).toBe(1); // strike didn't increase!
  });

  it('returning player with comeback bonus gets +1 shield and 1.5x score', () => {
    const state = createGame('classic', 'test-seed', true);
    const rng = createRng('test-seed-comeback');
    expect(state.hasComebackBonus).toBe(true);
    expect(state.shields).toBe(1);

    state.targets.push({
      id: 102,
      value: 13,
      kind: 'number',
      isPrime: true,
      isGolden: false,
      x: 200,
      y: 300,
      vx: 0,
      vy: 0,
      radius: 40,
      rotation: 0,
      vRot: 0,
      sliced: false,
      sliceAngle: 0,
      halves: null,
      peaked: false,
      penalized: false,
      gravity: 800,
    });

    slice(state, { x: 150, y: 300 }, { x: 250, y: 300 }, rng);
    expect(state.score).toBe(15); // 10 * 1.5 = 15 points!
  });

  it('progresses smoothly toward Level 100', () => {
    const state = createGame('classic', 'test-seed');
    const rng = createRng('test-seed-level');

    state.wave = 45;
    state.primesCut = 90;

    state.targets.push({
      id: 103,
      value: 97,
      kind: 'number',
      isPrime: true,
      isGolden: false,
      x: 200,
      y: 300,
      vx: 0,
      vy: 0,
      radius: 40,
      rotation: 0,
      vRot: 0,
      sliced: false,
      sliceAngle: 0,
      halves: null,
      peaked: false,
      penalized: false,
      gravity: 800,
    });

    slice(state, { x: 150, y: 300 }, { x: 250, y: 300 }, rng);
    expect(state.level).toBeGreaterThanOrEqual(90);
    expect(state.level).toBeLessThanOrEqual(100);
  });

  it('resets stroke combo on stroke end', () => {
    const state = createGame('classic', 'test-seed');
    state.currentStrokePrimes = 2;
    onStrokeEnd(state);
    expect(state.currentStrokePrimes).toBe(0);
  });
});

describe('prime-ninja lives modes', () => {
  it('ends the run at the strike limit of the mode', () => {
    expect(createGame('classic', 's', false).maxStrikes).toBe(3);
    expect(createGame('classic', 's', false, 1).maxStrikes).toBe(1);
    expect(createGame('classic', 's', false, 5).maxStrikes).toBe(5);
  });
});
