import type { GameStorage } from '@halo/game-sdk';
import { describe, expect, it } from 'vitest';
import { CampaignProgress } from '../src/campaign-progress';

function memoryStorage(
  initial: Record<string, unknown> = {},
): GameStorage & { data: Record<string, unknown> } {
  const data = { ...initial };
  return {
    data,
    get: async <T>(key: string) => (key in data ? (data[key] as T) : null),
    set: async <T>(key: string, value: T) => {
      data[key] = value;
    },
    remove: async (key: string) => {
      delete data[key];
    },
  };
}

describe('CampaignProgress', () => {
  it('starts on level 1 with nothing saved', async () => {
    const p = new CampaignProgress(memoryStorage(), 'k', 30);
    await p.load();
    expect(p.startLevel).toBe(1);
  });

  it('moves to the next level after a clear and never goes back', async () => {
    const storage = memoryStorage();
    const p = new CampaignProgress(storage, 'k', 30);
    await p.load();
    p.complete(1);
    p.complete(2);
    p.complete(1);
    expect(p.startLevel).toBe(3);
    expect(storage.data.k).toBe(3);
  });

  it('resumes from saved progress', async () => {
    const p = new CampaignProgress(memoryStorage({ k: 8 }), 'k', 30);
    await p.load();
    expect(p.startLevel).toBe(8);
  });

  it('stays on the last level once every level is cleared', async () => {
    const p = new CampaignProgress(memoryStorage(), 'k', 5);
    await p.load();
    p.complete(5);
    expect(p.startLevel).toBe(5);
  });

  it('ignores corrupt saved values', async () => {
    const p = new CampaignProgress(memoryStorage({ k: 'oops' }), 'k', 30);
    await p.load();
    expect(p.startLevel).toBe(1);
  });

  it('records stars under their own key and keeps only the best', async () => {
    const storage = memoryStorage({ k: 4 });
    const p = new CampaignProgress(storage, 'k', 30);
    await p.load();
    expect(p.startLevel).toBe(4);
    expect(p.starsFor(3)).toBe(0);
    p.recordStars(3, 2);
    p.recordStars(3, 1);
    expect(p.starsFor(3)).toBe(2);
    await Promise.resolve();
    expect(storage.data['k']).toBe(4);
    expect(storage.data['k.stars']).toEqual({ 3: 2 });
    const again = new CampaignProgress(storage, 'k', 30);
    await again.load();
    expect(again.starsFor(3)).toBe(2);
  });

  it('ignores corrupt saved stars', async () => {
    const p = new CampaignProgress(memoryStorage({ 'k.stars': { 1: 9, 2: 'x', 3: 3 } }), 'k', 30);
    await p.load();
    expect([p.starsFor(1), p.starsFor(2), p.starsFor(3)]).toEqual([0, 0, 3]);
  });
});
