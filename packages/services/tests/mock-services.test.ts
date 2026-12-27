import { describe, expect, it } from 'vitest';
import { createMockServices } from '../src';

const sub = (mode: string, score: number, direction: 'higher' | 'lower' = 'higher') => ({
  mode,
  score,
  seed: 's',
  durationMs: 1,
  direction,
});

describe('mock services: storage namespacing', () => {
  it('keeps each game’s keys separate', async () => {
    const services = createMockServices();
    await services.storageFactory('game-a').set('k', 1);
    expect(await services.storageFactory('game-a').get('k')).toBe(1);
    expect(await services.storageFactory('game-b').get('k')).toBeNull();
  });

  it('keeps each profile’s data separate', async () => {
    const services = createMockServices();
    await services.storageFactory('g').set('k', 'first');
    const second = await services.profileService.create('Second', '🐼');
    await services.profileService.setActive(second.id);
    expect(await services.storageFactory('g').get('k')).toBeNull();
  });
});

describe('mock services: scores and records', () => {
  it('tracks personal bests per direction', async () => {
    const records = createMockServices().recordsFactory('g');
    expect((await records.submitScore(sub('m', 10))).isPersonalBest).toBe(true);
    expect((await records.submitScore(sub('m', 5))).isPersonalBest).toBe(false);
    expect((await records.submitScore(sub('t', 100, 'lower'))).isPersonalBest).toBe(true);
    expect((await records.submitScore(sub('t', 90, 'lower'))).isPersonalBest).toBe(true);
  });

  it('exposes only reads through the game-bound score service', async () => {
    const services = createMockServices();
    await services.recordsFactory('g').submitScore(sub('m', 42));
    const scores = services.scoresFactory('g', 'higher');
    expect(await scores.best('m')).toBe(42);
    expect(await services.scoresFactory('other', 'higher').best('m')).toBeNull();
    expect('submitScore' in scores).toBe(false);
  });

  it('saves, loads and clears resumable state', async () => {
    const records = createMockServices().recordsFactory('g');
    await records.saveState({ mode: 'm', seed: 's', stateJson: '{}' });
    expect(await records.loadState()).toEqual({ mode: 'm', seed: 's', stateJson: '{}' });
    await records.clearState();
    expect(await records.loadState()).toBeNull();
  });

  it('deleting a profile removes its scores and refuses the last profile', async () => {
    const services = createMockServices();
    const first = services.profileService.active();
    const second = await services.profileService.create('Two', '🐙');
    await services.profileService.setActive(second.id);
    await services.recordsFactory('g').submitScore(sub('m', 7));
    await services.profileService.remove(second.id);
    expect(services.profileService.active().id).toBe(first.id);
    expect(await services.scoresFactory('g', 'higher').best('m')).toBeNull();
    await expect(services.profileService.remove(first.id)).rejects.toThrow();
  });

  it('lists the leaderboard across profiles', async () => {
    const services = createMockServices();
    await services.recordsFactory('g').submitScore(sub('m', 10));
    const other = await services.profileService.create('Other', '🐙');
    await services.profileService.setActive(other.id);
    await services.recordsFactory('g').submitScore(sub('m', 30));
    const top = await services.leaderboardService.top('g', 'm', 'higher', 5);
    expect(top.map((row) => [row.nickname, row.score])).toEqual([
      ['Other', 30],
      ['TurboOtter42', 10],
    ]);
  });

  it("keeps only each player's best run on a game leaderboard", async () => {
    const services = createMockServices();
    const records = services.recordsFactory('g');
    await records.submitScore(sub('m', 10));
    await records.submitScore(sub('m', 25));
    await records.submitScore(sub('m', 5));
    const top = await services.leaderboardService.top('g', 'm', 'higher', 5);
    expect(top.map((row) => row.score)).toEqual([25]);
    expect(top[0]?.profileId).toBe(services.profileService.active().id);
  });

  it('ranks the central leaderboard by total XP and skips players without any', async () => {
    const services = createMockServices();
    await services.recordsFactory('__halo__').incrementStat('xp', 300);
    const other = await services.profileService.create('Other', '🐙');
    await services.profileService.setActive(other.id);
    await services.recordsFactory('__halo__').incrementStat('xp', 900);
    await services.profileService.create('Idle', '🦊');
    const board = await services.leaderboardService.central(10);
    expect(board.map((row) => [row.nickname, row.xp])).toEqual([
      ['Other', 900],
      ['TurboOtter42', 300],
    ]);
  });
});
