import { GameSession, type GameEntry } from '@halo/game-host';
import { offeredModes, type GameModule } from '@halo/game-sdk';
import type { PlatformAdapter } from './adapter';
import { createOverlay } from './overlay';
import { SaveStore } from './save-store';
import { createPlatformServices } from './services';

export interface BootOptions {
  adapter: PlatformAdapter;
  game: GameModule;
  /** Mode to launch; defaults to the game's first offered mode. */
  mode?: string;
}

/** Boot one game inside a platform: init, load the save, open the session, signal ready, start. */
export async function bootGame({ adapter, game, mode }: BootOptions): Promise<void> {
  await adapter.init();

  const root = document.getElementById('game-root');
  if (!root) throw new Error('Missing #game-root');
  const { manifest } = game;

  const store = new SaveStore(manifest.id, adapter);
  await store.load();

  const { services, audio } = createPlatformServices(adapter, manifest, root, store);
  const entry: GameEntry = { manifest, load: async () => game };
  const launch = mode || offeredModes(manifest)[0]?.id || manifest.modes[0]!.id;
  const session = new GameSession({ entry, mode: launch, root, services });

  const direction = manifest.scoring.direction;
  let lastSent: unknown = null;
  session.subscribe(createOverlay(root, () => session.restart()));
  session.subscribe((snapshot) => {
    const result = snapshot.lastResult;
    if (snapshot.state !== 'gameover' || !result || result === lastSent) return;
    lastSent = result;
    const best = store.best(result.mode);
    // Only "higher is better" scores map onto platform leaderboards, and the best sent must match the save.
    if (direction !== 'higher' || best === null) return;
    void adapter
      .submitScore?.({ gameId: manifest.id, mode: result.mode, score: best, direction })
      .catch(() => adapter.logError());
  });

  await session.open();
  await adapter.ready();
  session.start({ resume: store.loadRun() !== null });

  // The host may evict the game right after pausing it, so save immediately.
  adapter.onPause(() => {
    session.pause();
    void store.flush();
  });
  adapter.onResume(() => session.resume());
  adapter.onAudioEnabledChange((enabled) => {
    if (!enabled) audio.stopAll();
    audio.updateVolumes?.();
  });
}
