import { localLoad, localSave, noop, type PlatformAdapter } from '@halo/platform-core';

interface FbLeaderboard {
  setScoreAsync(score: number, extraData?: string): Promise<unknown>;
}

/** Subset of the `FBInstant` global injected by the Instant Games SDK script. */
interface FbInstant {
  initializeAsync(): Promise<void>;
  setLoadingProgress(percentage: number): void;
  startGameAsync(): Promise<void>;
  onPause(cb: () => void): void;
  getLeaderboardAsync(name: string): Promise<FbLeaderboard>;
  player: {
    getDataAsync(keys: string[]): Promise<Record<string, unknown>>;
    setDataAsync(data: Record<string, unknown>): Promise<void>;
    flushDataAsync(): Promise<void>;
  };
}

declare global {
  // eslint-disable-next-line no-var
  var FBInstant: FbInstant | undefined;
}

const SAVE_KEY = 'save';
/** Facebook stores up to 1 MB of player data; stay well under it. */
const SAVE_LIMIT = 200 * 1024;
const localKey = (gameId: string): string => `fb:${gameId}`;
const leaderboardName = (gameId: string, mode: string): string =>
  `${gameId}_${mode}`.replace(/[^A-Za-z0-9_]/g, '_');

/** Set by init(): false when the SDK is missing or refuses to start (local preview). */
let live = false;

export const facebookAdapter: PlatformAdapter = {
  id: 'facebook',
  saveLimitBytes: SAVE_LIMIT,
  async init() {
    try {
      await globalThis.FBInstant?.initializeAsync();
      live = globalThis.FBInstant !== undefined;
    } catch {
      live = false;
    }
  },
  async ready() {
    if (!live) return;
    // The loading screen has to reach 100% before the game may start.
    globalThis.FBInstant?.setLoadingProgress(100);
    await globalThis.FBInstant?.startGameAsync();
  },
  async loadSave(gameId) {
    if (!live) return localLoad(localKey(gameId));
    const data = await globalThis.FBInstant!.player.getDataAsync([SAVE_KEY]);
    const raw = data[SAVE_KEY];
    return typeof raw === 'string' ? raw : '';
  },
  async writeSave(gameId, data) {
    if (!live) return localSave(localKey(gameId), data);
    const { player } = globalThis.FBInstant!;
    await player.setDataAsync({ [SAVE_KEY]: data });
    await player.flushDataAsync();
  },
  onPause(cb) {
    if (live) globalThis.FBInstant?.onPause(cb);
    return noop;
  },
  // Facebook has no resume event: come back when the page is visible and focused again.
  onResume(cb) {
    const handler = (): void => {
      if (document.visibilityState === 'visible') cb();
    };
    document.addEventListener('visibilitychange', handler);
    window.addEventListener('focus', handler);
    return () => {
      document.removeEventListener('visibilitychange', handler);
      window.removeEventListener('focus', handler);
    };
  },
  isAudioEnabled: () => true,
  onAudioEnabledChange: () => noop,
  async submitScore({ gameId, mode, score }) {
    if (!live) return;
    const board = await globalThis.FBInstant!.getLeaderboardAsync(leaderboardName(gameId, mode));
    await board.setScoreAsync(Math.floor(score));
  },
  logError: noop,
};
