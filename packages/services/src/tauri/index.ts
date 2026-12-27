import type { AppServices, EntitlementService, LeaderboardService } from '@halo/game-sdk';
import { WebAudioService } from '../audio/web-audio';
import { createP2PService } from '../p2p/service';
import { createTauriTransport } from '../p2p/tauri-transport';
import { createShareService } from '../share/score-card';
import {
  leaderboardCentral,
  profileCreate,
  profileList,
  resetAllData,
  scoreTop,
  settingsGetAll,
} from './commands';
import { createTauriHaptics } from './haptics';
import { createTauriLogger } from './logger';
import { createProfileService } from './profiles';
import { createGameStorage, createReadonlyScores, createRunRecords } from './records';
import { createSettingsService, parseSettings } from './settings';

export interface BootHelpers {
  newNickname(): string;
  newAvatar(): string;
}

const leaderboardService: LeaderboardService = { top: scoreTop, central: leaderboardCentral };
const entitlementService: EntitlementService = { isUnlocked: () => true };

/** Create the default profile on first launch and return the one to use. */
async function ensureProfile(helpers: BootHelpers, activeId: string) {
  const profiles = await profileList();
  const existing = profiles.find((profile) => profile.id === activeId) ?? profiles[0];
  return existing ?? (await profileCreate(helpers.newNickname(), helpers.newAvatar()));
}

/** Build every service against the Rust backend. Only call inside Tauri. */
export async function createTauriServices(helpers: BootHelpers): Promise<AppServices> {
  const logger = createTauriLogger();
  const settings = createSettingsService(parseSettings(await settingsGetAll()));
  const first = await ensureProfile(helpers, settings.get('active_profile_id'));
  await settings.set('active_profile_id', first.id);
  const profileService = createProfileService(settings, first);
  const active = profileService.active;

  return {
    profileService,
    settingsService: settings,
    leaderboardService,
    entitlementService,
    shareService: createShareService(),
    p2pService: createP2PService(createTauriTransport(), () => {
      const { nickname, avatar } = profileService.active();
      return { name: nickname, avatar };
    }),
    hapticsService: createTauriHaptics(() => settings.get('haptics_enabled')),
    audioService: new WebAudioService({
      getSfxVolume: () => settings.get('sfx_volume'),
      getMusicVolume: () => settings.get('music_volume'),
      logger,
    }),
    logger,
    storageFactory: (gameId) => createGameStorage(active, gameId),
    scoresFactory: (gameId, direction) => createReadonlyScores(active, gameId, direction),
    recordsFactory: (gameId) => createRunRecords(active, gameId),
    async resetAll() {
      await resetAllData();
      const fresh = await profileCreate(helpers.newNickname(), helpers.newAvatar());
      await profileService.setActive(fresh.id);
    },
  };
}
