import { offeredModes } from '@halo/game-sdk';
import type { AppServices } from '@halo/game-sdk';
import type { RegistryEntry } from '../registry';

/** Best score per live game for its default mode, for the launcher cards. */
export async function loadBestScores(
  games: readonly RegistryEntry[],
  services: AppServices,
): Promise<Record<string, number | null>> {
  const live = games.filter((game) => game.manifest.status === 'live');
  const entries = await Promise.all(
    live.map(async ({ manifest }) => {
      const defaultMode = offeredModes(manifest)[0]?.id ?? 'normal';
      const scores = services.scoresFactory(manifest.id, manifest.scoring.direction);
      return [manifest.id, await scores.best(defaultMode).catch(() => null)] as const;
    }),
  );
  return Object.fromEntries(entries);
}
