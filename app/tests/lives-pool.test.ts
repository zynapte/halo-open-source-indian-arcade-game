import { getLivesConfig, type LivesState } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { buildView, mergeBanks, packLeftMs, poolAt } from '../src/state/lives-pool';
import { POOL } from '../src/state/lives-types';

const config = getLivesConfig(1);
const NOW = 1_800_000_000_000;
const bank = (lives: number): LivesState => ({
  lives,
  anchor: lives >= config.regenCap ? null : NOW,
});

describe('shared lives pool', () => {
  it('turns per-game banks from an old save into one pool with the fullest bank', () => {
    const merged = mergeBanks({ tetris: bank(1), memory: bank(4), snake: bank(2) }, config, NOW);
    expect(Object.keys(merged ?? {})).toEqual([POOL]);
    expect(merged?.[POOL]?.lives).toBe(4);
  });

  it('leaves an already shared pool, or an empty save, alone', () => {
    expect(mergeBanks({ [POOL]: bank(3) }, config, NOW)).toBeNull();
    expect(mergeBanks({}, config, NOW)).toBeNull();
  });

  it('gives a new player a full pool and brings lives back over time', () => {
    expect(poolAt({}, config, NOW).lives).toBe(config.startLives);
    const later = poolAt({ [POOL]: bank(1) }, config, NOW + config.regenMs * 2);
    expect(later.lives).toBe(3);
  });

  it('a pack counts down to zero and makes runs free in the view', () => {
    expect(packLeftMs(NOW + 5000, NOW)).toBe(5000);
    expect(packLeftMs(NOW - 1, NOW)).toBe(0);
    const paid = buildView({ config, bank: bank(2), now: NOW }, 0, 0);
    expect(paid.unlimited).toBe(false);
    expect(buildView({ config, bank: bank(2), now: NOW }, 0, 60_000).unlimited).toBe(true);
    expect(buildView({ config, bank: bank(2), now: NOW }, 60_000, 0).unlimited).toBe(true);
    expect(paid.lives).toBe(2);
  });
});
