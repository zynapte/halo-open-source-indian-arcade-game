import type { GameManifest, GameModule } from '@halo/game-sdk';

function _placeholder(
  manifest: Partial<GameManifest> &
    Pick<GameManifest, 'id' | 'name' | 'category' | 'tagline' | 'icon' | 'accent'>,
) {
  return {
    manifest: {
      version: '0.1.0',
      sdkVersion: '^0.1.0',
      scoring: { direction: 'higher', unit: 'pts', format: 'int' },
      modes: [{ id: 'normal', name: 'Standard' }],
      tier: 'free',
      status: 'coming-soon',
      ...manifest,
    } satisfies GameManifest,
    load: (): Promise<GameModule> => Promise.reject(new Error('Coming soon')),
  };
}

export const comingSoon: { manifest: GameManifest; load: () => Promise<GameModule> }[] = [];
