import type { Logger, RunRecords } from '@halo/game-sdk';
import type { GameManifest, GameStorage, ReadonlyScoreService } from '@halo/game-sdk';
import type { SessionServices } from '@halo/game-host';
import { WebAudioService, createInputService } from '@halo/services';
import type { SaveStore } from './save-store';
import type { PlatformAdapter } from './adapter';

const makeLogger = (adapter: PlatformAdapter): Logger => ({
  debug: () => {},
  info: () => {},
  warn: (message, data) => console.warn(message, data ?? ''),
  error: (message, data) => {
    console.error(message, data ?? '');
    adapter.logError();
  },
});

function storage(store: SaveStore): GameStorage {
  return {
    async get<T>(key: string): Promise<T | null> {
      const raw = store.getValue(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    },
    async set<T>(key: string, value: T): Promise<void> {
      store.setValue(key, JSON.stringify(value));
    },
    async remove(key: string): Promise<void> {
      store.removeValue(key);
    },
  };
}

const scores = (store: SaveStore): ReadonlyScoreService => ({
  best: async (mode) => store.best(mode),
  history: async (mode, limit) => store.history(mode, limit),
});

const records = (store: SaveStore): RunRecords => ({
  submitScore: async (submission) => store.submit(submission),
  async incrementStat(key, by) {
    store.incrementStat(key, by);
  },
  async saveState(run) {
    store.saveRun(run);
  },
  loadState: async () => store.loadRun(),
  async clearState() {
    store.clearRun();
  },
});

export interface PlatformServices {
  services: SessionServices;
  audio: WebAudioService;
}

/** Game services backed by the platform save, with all sound gated by the platform's audio state. */
export function createPlatformServices(
  adapter: PlatformAdapter,
  manifest: GameManifest,
  root: HTMLElement,
  store: SaveStore,
): PlatformServices {
  const logger = makeLogger(adapter);
  const volume = (base: number) => (): number => (adapter.isAudioEnabled() ? base : 0);
  const audio = new WebAudioService({
    getSfxVolume: volume(1),
    getMusicVolume: volume(0.7),
    logger,
  });
  const services: SessionServices = {
    input: createInputService(root, { keyboardGestures: true }),
    audio,
    haptics: { play: (kind) => adapter.haptic?.(kind) },
    storage: storage(store),
    scores: scores(store),
    records: records(store),
    profile: { id: `yt-${manifest.id}`, nickname: 'Player', avatar: 'av-05' },
    logger,
  };
  return { services, audio };
}
