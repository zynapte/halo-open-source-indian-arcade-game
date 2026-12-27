import type {
  AppServices,
  HapticsService,
  Logger,
  ManagedAudio,
  Profile,
  ProfileService,
} from '@halo/game-sdk';
import { LoopbackHub } from '../p2p/loopback';
import { createP2PService } from '../p2p/service';
import { createShareService } from '../share/score-card';
import { createSettingsService, SETTINGS_DEFAULTS } from '../tauri/settings';
import { MemoryBackend } from './memory-backend';
import { createMemoryGameServices } from './memory-games';

export interface MockOptions {
  audio?: ManagedAudio;
  haptics?: HapticsService;
  logger?: Logger;
  nickname?: string;
  avatar?: string;
}

const silentAudio: ManagedAudio = {
  async load() {},
  play() {},
  playTone() {},
  music() {},
  stopAll() {},
  unlock() {},
  suspend() {},
  resumeContext() {},
  updateVolumes() {},
};

const consoleLogger: Logger = {
  debug: (message, data) => console.debug('[mock]', message, data ?? ''),
  info: (message, data) => console.info('[mock]', message, data ?? ''),
  warn: (message, data) => console.warn('[mock]', message, data ?? ''),
  error: (message, data) => console.error('[mock]', message, data ?? ''),
};

/** One in-memory network shared by every mock service in this page. */
const devHub = new LoopbackHub();

function createMockProfileService(
  backend: MemoryBackend,
  settings: AppServices['settingsService'],
  first: Profile,
): ProfileService {
  let active = first;
  return {
    list: async () => [...backend.profiles],
    active: () => active,
    async setActive(id) {
      const found = backend.profiles.find((profile) => profile.id === id);
      if (!found) return;
      active = found;
      await settings.set('active_profile_id', id);
    },
    async create(nickname, avatar) {
      return backend.addProfile(nickname, avatar);
    },
    async update(id, nickname, avatar) {
      const profile = backend.profiles.find((item) => item.id === id);
      if (!profile) throw new Error('Profile not found');
      Object.assign(profile, { nickname, avatar });
      return profile;
    },
    async remove(id) {
      backend.removeProfile(id);
      if (active.id !== id) return;
      active = backend.profiles[0] ?? active;
      await settings.set('active_profile_id', active.id);
    },
  };
}

/** Every service in memory, for the browser dev harness, unit tests and `pnpm dev`. */
export function createMockServices(options: MockOptions = {}): AppServices {
  const logger = options.logger ?? consoleLogger;
  const backend = new MemoryBackend();
  const first = backend.addProfile(options.nickname ?? 'TurboOtter42', options.avatar ?? 'av-01');
  const settings = createSettingsService(
    { ...SETTINGS_DEFAULTS, active_profile_id: first.id, debug_enabled: true },
    async () => {},
  );
  const profileService = createMockProfileService(backend, settings, first);

  return {
    profileService,
    settingsService: settings,
    leaderboardService: {
      top: async (...args) => backend.top(...args),
      central: async (limit) => backend.central(limit),
    },
    entitlementService: { isUnlocked: () => true },
    shareService: createShareService(),
    // Browser dev has no real network: devices on the hub only see each other.
    p2pService: createP2PService(devHub.device('192.168.0.2'), () => {
      const { nickname, avatar } = profileService.active();
      return { name: nickname, avatar };
    }),
    hapticsService: options.haptics ?? { play: (kind) => logger.debug(`haptic:${kind}`) },
    audioService: options.audio ?? silentAudio,
    logger,
    ...createMemoryGameServices(backend, profileService.active),
    async resetAll() {
      backend.reset();
      const fresh = backend.addProfile(
        options.nickname ?? 'TurboOtter42',
        options.avatar ?? 'av-01',
      );
      await profileService.setActive(fresh.id);
    },
  };
}
