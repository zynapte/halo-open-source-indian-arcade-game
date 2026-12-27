import { nicknameFor } from '../boot/nickname';
import type { AppServices } from '@halo/game-sdk';
import { registry } from '../registry';
import { onCentralPush } from '../state/central';
import { appCoins } from '../state/coins.svelte';
import { appGamification } from '../state/gamification.svelte';
import { appAuth } from './auth.svelte';
import type { DeleteResult } from './delete-account';
import { exchangeCoins, readBoard, readCentral, writeCentral, writeScore, type Who } from './data';
import { appFlags } from './flags.svelte';
import { firebase, type Firebase } from './firebase';
import { resolveProgress } from './resolve';
import type { BoardEntry, CentralEntry, ScoreDirection } from './schema';

const COIN_SYNC_DELAY_MS = 2500;

let services: AppServices | null = null;
let coinTimer: ReturnType<typeof setTimeout> | undefined;

/** The signed-in player, with the generated name and the avatar the boards show. */
function who(): Who | null {
  const user = appAuth.user;
  if (!user || !services) return null;
  const { avatar } = services.profileService.active();
  return { uid: user.uid, nickname: nicknameFor(user.uid), avatar };
}

/** Send this device's coin changes to the account and take the account's totals back. */
async function syncCoins(): Promise<void> {
  const me = who();
  const fb = await firebase();
  if (!me || !fb) return;
  const pushed = appCoins.pending;
  try {
    appCoins.applyCloud(await exchangeCoins(fb, me.uid, pushed), pushed);
  } catch {
    // Offline or refused: the changes stay pending and go out next time.
  }
}

function syncCoinsSoon(): void {
  clearTimeout(coinTimer);
  coinTimer = setTimeout(() => void syncCoins(), COIN_SYNC_DELAY_MS);
}

/** Every live board, for uploading saved best scores or deleting the account's. */
function liveBoards(): { gameId: string; mode: string; direction: ScoreDirection }[] {
  return registry
    .filter(({ manifest }) => manifest.status === 'live' && !manifest.debugOnly)
    .flatMap(({ manifest }) =>
      manifest.modes.map((m) => ({
        gameId: manifest.id,
        mode: m.id,
        direction: manifest.scoring.direction,
      })),
    );
}

async function uploadBests(fb: Firebase, me: Who): Promise<void> {
  if (!services || !appFlags.leaderboard) return;
  for (const board of liveBoards()) {
    const scores = services.scoresFactory(board.gameId, board.direction);
    const best = await scores.best(board.mode).catch(() => null);
    if (best !== null) void writeScore(fb, me, { ...board, score: best }).catch(() => {});
  }
  void writeCentral(fb, me, { xp: appGamification.totalXp, runs: appGamification.runsCount }).catch(
    () => {},
  );
}

/** After signing in: sort out whose progress is kept, then sync coins and send the saved best scores. */
async function onSignedIn(): Promise<void> {
  const me = who();
  const fb = await firebase();
  if (!me || !fb || !services) return;
  const outcome = await resolveProgress({ fb, me, boards: liveBoards() });
  if (outcome === 'cancelled') return void appAuth.signOut();
  if (outcome === 'offline') return; // asked again when the phone is back online
  if (outcome !== 'account') appCoins.setAccount(me.uid);
  await syncCoins();
  if (outcome !== 'account') await uploadBests(fb, me);
}

/**
 * The online side, always optional. Every call quietly does nothing for a guest or in a build without
 * Firebase settings, so the offline app never waits on, or breaks because of, the network.
 */
export const appCloud = {
  async init(app: AppServices): Promise<void> {
    services = app;
    appFlags.init();
    onCentralPush((xp, runs) => {
      const me = who();
      if (!appFlags.leaderboard) return;
      void firebase().then((fb) => fb && me && writeCentral(fb, me, { xp, runs }).catch(() => {}));
    });
    appAuth.subscribe((user) => {
      if (user) void onSignedIn();
      else appCoins.setAccount(null);
    });
    appCoins.subscribeChange(syncCoinsSoon);
    window.addEventListener('online', () => {
      syncCoinsSoon();
      if (appAuth.user && appCoins.linkedTo !== appAuth.user.uid) void onSignedIn();
    });
    await appAuth.init();
  },

  /** Delete the account and everything stored online for it; this device keeps its own progress. */
  deleteAccount(): Promise<DeleteResult> {
    return appAuth.deleteAccount(liveBoards());
  },

  /** Send a new personal best to its online board (the rules ignore anything that is not a better score). */
  async submitScore(run: {
    gameId: string;
    mode: string;
    score: number;
    direction: ScoreDirection;
  }): Promise<void> {
    if (!appFlags.leaderboard) return;
    const me = who();
    const fb = await firebase();
    if (me && fb) await writeScore(fb, me, run).catch(() => {});
  },

  async top(
    gameId: string,
    mode: string,
    direction: ScoreDirection,
    limit: number,
  ): Promise<BoardEntry[]> {
    const fb = appFlags.leaderboard ? await firebase() : null;
    return fb ? readBoard(fb, { gameId, mode, direction, limit }) : [];
  },

  async central(limit: number): Promise<CentralEntry[]> {
    const fb = appFlags.leaderboard ? await firebase() : null;
    return fb ? readCentral(fb, limit) : [];
  },
};
