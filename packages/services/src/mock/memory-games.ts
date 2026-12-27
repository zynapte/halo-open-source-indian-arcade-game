import type { AppServices, GameStorage, Profile } from '@halo/game-sdk';
import type { MemoryBackend } from './memory-backend';

type GameServices = Pick<AppServices, 'storageFactory' | 'scoresFactory' | 'recordsFactory'>;

function memoryStorage(
  backend: MemoryBackend,
  activeProfile: () => Profile,
  gameId: string,
): GameStorage {
  return {
    async get<T>(key: string): Promise<T | null> {
      const raw = backend.getValue(activeProfile().id, gameId, key);
      return raw === null ? null : (JSON.parse(raw) as T);
    },
    async set<T>(key: string, value: T): Promise<void> {
      backend.setValue(activeProfile().id, gameId, key, JSON.stringify(value));
    },
    async remove(key) {
      backend.removeValue(activeProfile().id, gameId, key);
    },
  };
}

/** Game-bound storage, score reads and run records over the in-memory backend. */
export function createMemoryGameServices(
  backend: MemoryBackend,
  activeProfile: () => Profile,
): GameServices {
  return {
    storageFactory: (gameId) => memoryStorage(backend, activeProfile, gameId),
    scoresFactory: (gameId, direction) => ({
      best: async (mode) => backend.best(activeProfile().id, gameId, mode, direction),
      history: async (mode, limit) =>
        backend.history(activeProfile().id, gameId, mode, limit).map((row) => ({
          score: row.score,
          durationMs: row.durationMs,
          createdAt: row.createdAt,
          seed: row.seed,
        })),
    }),
    recordsFactory: (gameId) => ({
      submitScore: async (submission) => backend.submit(activeProfile().id, gameId, submission),
      async incrementStat(key, by) {
        backend.incrementStat(activeProfile().id, gameId, key, by);
      },
      async saveState(run) {
        backend.saveState(activeProfile().id, gameId, run);
      },
      loadState: async () => backend.loadState(activeProfile().id, gameId),
      async clearState() {
        backend.clearState(activeProfile().id, gameId);
      },
    }),
  };
}
