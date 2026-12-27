import { localLoad, localSave, noop, type PlatformAdapter } from '@halo/platform-core';

/** Subset of the `ytgame` global injected by the Playables SDK script. */
interface YtGame {
  IN_PLAYABLES_ENV: boolean;
  game: {
    firstFrameReady(): void;
    gameReady(): void;
    saveData(data: string): Promise<void>;
    loadData(): Promise<string>;
  };
  engagement: { sendScore(score: { value: number }): Promise<void> };
  system: {
    onPause(cb: () => void): () => void;
    onResume(cb: () => void): () => void;
    isAudioEnabled(): boolean;
    onAudioEnabledChange(cb: (enabled: boolean) => void): () => void;
  };
  health?: { logError(): void };
}

declare global {
  // eslint-disable-next-line no-var
  var ytgame: YtGame | undefined;
}

const sdk = (): YtGame | undefined =>
  globalThis.ytgame?.IN_PLAYABLES_ENV ? globalThis.ytgame : undefined;
const localKey = (gameId: string): string => `playable:${gameId}`;

/** Playables allow 3 MiB per save and recommend staying under 500 KiB. */
const SAVE_LIMIT = 500 * 1024;

export const youtubeAdapter: PlatformAdapter = {
  id: 'youtube',
  saveLimitBytes: SAVE_LIMIT,
  async init() {
    // Tell YouTube a loading screen is up before any heavy work.
    sdk()?.game.firstFrameReady();
  },
  async ready() {
    sdk()?.game.gameReady();
  },
  async loadSave(gameId) {
    const yt = sdk();
    return yt ? yt.game.loadData() : localLoad(localKey(gameId));
  },
  async writeSave(gameId, data) {
    const yt = sdk();
    if (yt) await yt.game.saveData(data);
    else localSave(localKey(gameId), data);
  },
  onPause: (cb) => sdk()?.system.onPause(cb) ?? noop,
  onResume: (cb) => sdk()?.system.onResume(cb) ?? noop,
  isAudioEnabled: () => sdk()?.system.isAudioEnabled() ?? true,
  onAudioEnabledChange: (cb) => sdk()?.system.onAudioEnabledChange(cb) ?? noop,
  async submitScore({ score }) {
    const value = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(score)));
    await sdk()?.engagement.sendScore({ value });
  },
  logError() {
    try {
      sdk()?.health?.logError();
    } catch {
      // Logging is best effort.
    }
  },
};
