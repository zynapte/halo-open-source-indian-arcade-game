import type { HapticKind } from '@halo/game-sdk';
import { localLoad, localSave, noop, type PlatformAdapter } from '@halo/platform-core';

type Callback<T> = (error: string | null, result?: T) => void;

interface TgWebApp {
  version: string;
  initData: string;
  isVersionAtLeast(version: string): boolean;
  ready(): void;
  expand(): void;
  disableVerticalSwipes?(): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  onEvent(event: string, cb: () => void): void;
  offEvent(event: string, cb: () => void): void;
  CloudStorage: {
    setItem(key: string, value: string, cb?: Callback<boolean>): void;
    getItems(keys: string[], cb: Callback<Record<string, string>>): void;
    removeItems(keys: string[], cb?: Callback<boolean>): void;
  };
  HapticFeedback: {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
    notificationOccurred(type: 'error' | 'success' | 'warning'): void;
    selectionChanged(): void;
  };
}

declare global {
  // eslint-disable-next-line no-var
  var Telegram: { WebApp?: TgWebApp } | undefined;
}

const BACKGROUND = '#070b18';
/** CloudStorage values are limited to 4096 characters, so the save is split into chunks. */
const CHUNK = 3500;
/** Every chunk is one request: keep the save small (a handful of chunks). */
const SAVE_LIMIT = 20 * 1024;
const CLOUD_MIN_VERSION = '6.9';
const ACTIVE_EVENTS_MIN_VERSION = '8.0';

const app = (): TgWebApp | undefined => globalThis.Telegram?.WebApp;
const cloud = (): TgWebApp | undefined => {
  const a = app();
  return a?.isVersionAtLeast(CLOUD_MIN_VERSION) && a.initData !== '' ? a : undefined;
};
const localKey = (gameId: string): string => `tg:${gameId}`;
const countKey = (gameId: string): string => `halo_${gameId}_n`;
const chunkKey = (gameId: string, i: number): string => `halo_${gameId}_${i}`;

const call = <T>(run: (cb: Callback<T>) => void): Promise<T | undefined> =>
  new Promise((resolve, reject) =>
    run((error, result) => (error ? reject(new Error(error)) : resolve(result))),
  );

async function readCloud(a: TgWebApp, gameId: string): Promise<string> {
  const head = await call<Record<string, string>>((cb) =>
    a.CloudStorage.getItems([countKey(gameId)], cb),
  );
  const n = Number(head?.[countKey(gameId)] ?? 0);
  if (!n) return '';
  const keys = Array.from({ length: n }, (_, i) => chunkKey(gameId, i));
  const parts = await call<Record<string, string>>((cb) => a.CloudStorage.getItems(keys, cb));
  return keys.map((k) => parts?.[k] ?? '').join('');
}

async function writeCloud(a: TgWebApp, gameId: string, data: string): Promise<void> {
  const chunks = data.match(new RegExp(`[^]{1,${CHUNK}}`, 'g')) ?? [];
  const old = Number(
    (await call<Record<string, string>>((cb) => a.CloudStorage.getItems([countKey(gameId)], cb)))?.[
      countKey(gameId)
    ] ?? 0,
  );
  for (let i = 0; i < chunks.length; i++) {
    await call<boolean>((cb) => a.CloudStorage.setItem(chunkKey(gameId, i), chunks[i]!, cb));
  }
  await call<boolean>((cb) => a.CloudStorage.setItem(countKey(gameId), String(chunks.length), cb));
  const stale = Array.from({ length: Math.max(0, old - chunks.length) }, (_, i) =>
    chunkKey(gameId, chunks.length + i),
  );
  if (stale.length > 0) await call<boolean>((cb) => a.CloudStorage.removeItems(stale, cb));
}

function haptic(kind: HapticKind): void {
  const h = app()?.HapticFeedback;
  if (!h) return;
  if (kind === 'selection') h.selectionChanged();
  else if (kind === 'success' || kind === 'warning' || kind === 'error')
    h.notificationOccurred(kind);
  else h.impactOccurred(kind === 'heavy' ? 'heavy' : 'light');
}

export const telegramAdapter: PlatformAdapter = {
  id: 'telegram',
  saveLimitBytes: SAVE_LIMIT,
  async init() {
    const a = app();
    if (!a) return;
    a.expand();
    // Swipe gestures in games must not collapse the Mini App.
    a.disableVerticalSwipes?.();
    a.setHeaderColor?.(BACKGROUND);
    a.setBackgroundColor?.(BACKGROUND);
  },
  async ready() {
    app()?.ready();
  },
  async loadSave(gameId) {
    const a = cloud();
    return a ? readCloud(a, gameId) : localLoad(localKey(gameId));
  },
  async writeSave(gameId, data) {
    const a = cloud();
    if (a) await writeCloud(a, gameId, data);
    else localSave(localKey(gameId), data);
  },
  onPause(cb) {
    return listen('deactivated', 'hidden', cb);
  },
  onResume(cb) {
    return listen('activated', 'visible', cb);
  },
  isAudioEnabled: () => true,
  onAudioEnabledChange: () => noop,
  haptic,
  logError: noop,
};

/** `activated`/`deactivated` need Bot API 8.0; older clients fall back to page visibility. */
function listen(event: string, visibility: DocumentVisibilityState, cb: () => void): () => void {
  const a = app();
  if (a?.isVersionAtLeast(ACTIVE_EVENTS_MIN_VERSION)) {
    a.onEvent(event, cb);
    return () => a.offEvent(event, cb);
  }
  const handler = (): void => {
    if (document.visibilityState === visibility) cb();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
