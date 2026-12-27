import type { GameStorage } from '@halo/game-sdk';
import { describe, expect, it } from 'vitest';
import { CampaignProgress } from '../src/campaign-progress';

function memory(start: Record<string, unknown> = {}): GameStorage {
  const data = { ...start };
  return {
    get: async <T>(key: string) => (data[key] ?? null) as T | null,
    set: async (key: string, value: unknown) => void (data[key] = value),
    remove: async (key: string) => void delete data[key],
  } as GameStorage;
}

describe('endless level ladder', () => {
  it('unlocks one level at a time and never goes back', async () => {
    const storage = memory();
    const first = await CampaignProgress.endless(storage, 'k');
    expect(first.startLevel).toBe(1);
    first.reach(2);
    first.reach(1);
    expect((await CampaignProgress.endless(storage, 'k')).startLevel).toBe(2);
  });

  it('keeps counting past any old level cap', async () => {
    const progress = await CampaignProgress.endless(memory({ k: 500 }), 'k');
    expect(progress.startLevel).toBe(500);
  });

  it('reads an older Water Sort save', async () => {
    const storage = memory({ k: { currentLevel: 12 } });
    expect((await CampaignProgress.endless(storage, 'k')).startLevel).toBe(12);
  });
});
