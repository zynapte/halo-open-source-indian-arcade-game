/// <reference types="vite/client" />
import { GameSession, type GameEntry } from '@halo/game-host';
import { WebAudioService, createInputService, createMockServices } from '@halo/services';
import type { GameModule, ManagedAudio } from '@halo/game-sdk';
import { createPanelLogger } from './log';
import { createOverlay } from './overlay';
import { bindPanel } from './panel';

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Harness markup is missing #${id}`);
  return element as T;
};

/** Only the requested game is ever imported; the glob keeps every other game un-loaded. */
const loaders = import.meta.glob<GameModule>('../../../games/*/src/index.ts');

function findLoader(gameId: string): (() => Promise<GameModule>) | undefined {
  const key = Object.keys(loaders).find((path) => path.includes(`/games/${gameId}/`));
  return key ? loaders[key] : undefined;
}

async function boot(): Promise<void> {
  const logger = createPanelLogger(byId('logs'));
  const load = findLoader(__GAME_ID__);
  if (!load) {
    logger.line(`No game "${__GAME_ID__}" in games/. Run: pnpm dev:game <game-id>`);
    return;
  }
  const { manifest } = await load();
  const entry: GameEntry = { manifest, load };
  const root = byId('game-root');
  const audio = new WebAudioService({ getSfxVolume: () => 1, getMusicVolume: () => 0.7, logger });
  const services = createMockServices({ logger, audio: audio as ManagedAudio });
  const query = new URLSearchParams(window.location.search);
  const mode = query.get('mode') || __GAME_MODE__ || manifest.modes[0]?.id || 'normal';
  const seed = query.get('seed') || __GAME_SEED__ || undefined;

  const session = new GameSession({
    entry,
    mode,
    root,
    fixedSeed: seed,
    services: {
      input: createInputService(root, { keyboardGestures: true }),
      audio,
      haptics: services.hapticsService,
      storage: services.storageFactory(manifest.id),
      scores: services.scoresFactory(manifest.id, manifest.scoring.direction),
      records: services.recordsFactory(manifest.id),
      profile: services.profileService.active(),
      logger,
    },
  });
  session.subscribe(createOverlay(byId('phone-frame')));
  bindPanel({ session, manifest, mode, seed, logger });
  await session.open();
  if (query.get('autostart')) session.start({ resume: false });
}

void boot();
