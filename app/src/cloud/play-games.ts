/**
 * Wrapper for Google Play Games services v2 via window.HaloPlayGames.
 * Supports zero-click sign-in, player profile fetching, leaderboards, and achievements.
 */

export interface PlayGamesPlayer {
  playerId: string;
  displayName: string;
  title?: string;
  iconImageUri?: string;
  hiResImageUri?: string;
}

interface NativePlayGames {
  isAvailable(): boolean;
  checkAuthenticated(requestId: string): void;
  signIn(requestId: string): void;
  getCurrentPlayer(requestId: string): void;
  requestServerSideAccess(
    serverClientId: string,
    forceRefreshToken: boolean,
    requestId: string,
  ): void;
  showLeaderboards(leaderboardId: string): void;
  submitScore(leaderboardId: string, score: number): void;
  showAchievements(): void;
  unlockAchievement(achievementId: string): void;
  incrementAchievement(achievementId: string, steps: number): void;
}

declare global {
  interface Window {
    HaloPlayGames?: NativePlayGames;
    __haloPlayGames?: { done(requestId: string, json: string): void };
  }
}

const TIMEOUT_MS = 30_000;
const pending = new Map<string, (json: string) => void>();
let reqId = 0;

function ensureBridgeReceiver(): void {
  if (typeof window !== 'undefined' && !window.__haloPlayGames) {
    window.__haloPlayGames = {
      done: (id, json) => pending.get(id)?.(json),
    };
  }
}

function callBridge<T>(fn: (bridge: NativePlayGames, id: string) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    ensureBridgeReceiver();
    if (typeof window === 'undefined' || !window.HaloPlayGames) {
      return reject(new Error('Play Games services unavailable'));
    }
    const id = `pgs-${++reqId}`;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Play Games request timed out'));
    }, TIMEOUT_MS);

    pending.set(id, (json: string) => {
      clearTimeout(timer);
      pending.delete(id);
      try {
        const parsed = JSON.parse(json) as { error?: string } & T;
        if (parsed.error) {
          reject(new Error(parsed.error));
        } else {
          resolve(parsed);
        }
      } catch {
        reject(new Error('Invalid response from Play Games bridge'));
      }
    });

    try {
      fn(window.HaloPlayGames, id);
    } catch (e) {
      clearTimeout(timer);
      pending.delete(id);
      reject(e instanceof Error ? e : new Error(String(e)));
    }
  });
}

/** Check if Play Games services bridge is present on this device. */
export function isPlayGamesAvailable(): boolean {
  return typeof window !== 'undefined' && !!window.HaloPlayGames?.isAvailable();
}

/** Check if the player is currently authenticated. */
export async function checkPlayGamesAuth(): Promise<boolean> {
  if (!isPlayGamesAvailable()) return false;
  try {
    const res = await callBridge<{ authenticated: boolean }>((bridge, id) =>
      bridge.checkAuthenticated(id),
    );
    return !!res.authenticated;
  } catch {
    return false;
  }
}

/** Explicitly sign in to Play Games services. */
export function signInPlayGames(): Promise<PlayGamesPlayer> {
  return callBridge<PlayGamesPlayer>((bridge, id) => bridge.signIn(id));
}

/** Fetch the currently signed-in player profile. */
export function getPlayGamesPlayer(): Promise<PlayGamesPlayer> {
  return callBridge<PlayGamesPlayer>((bridge, id) => bridge.getCurrentPlayer(id));
}

/** Retrieve an OAuth server authorization code to link with Firebase or a backend server. */
export async function requestPlayGamesServerAccess(
  serverClientId: string,
  forceRefreshToken = false,
): Promise<string> {
  const res = await callBridge<{ serverAuthCode: string }>((bridge, id) =>
    bridge.requestServerSideAccess(serverClientId, forceRefreshToken, id),
  );
  return res.serverAuthCode;
}

/** Show Play Games leaderboards overlay (all leaderboards if no ID is passed). */
export function showPlayGamesLeaderboards(leaderboardId = ''): void {
  if (typeof window !== 'undefined' && window.HaloPlayGames) {
    window.HaloPlayGames.showLeaderboards(leaderboardId);
  }
}

/** Submit a numerical score to a Play Games leaderboard. */
export function submitPlayGamesScore(leaderboardId: string, score: number): void {
  if (typeof window !== 'undefined' && window.HaloPlayGames && leaderboardId) {
    window.HaloPlayGames.submitScore(leaderboardId, score);
  }
}

/** Show the achievements overlay. */
export function showPlayGamesAchievements(): void {
  if (typeof window !== 'undefined' && window.HaloPlayGames) {
    window.HaloPlayGames.showAchievements();
  }
}

/** Unlock an achievement. */
export function unlockPlayGamesAchievement(achievementId: string): void {
  if (typeof window !== 'undefined' && window.HaloPlayGames && achievementId) {
    window.HaloPlayGames.unlockAchievement(achievementId);
  }
}

/** Increment progress towards an incremental achievement. */
export function incrementPlayGamesAchievement(achievementId: string, steps: number): void {
  if (typeof window !== 'undefined' && window.HaloPlayGames && achievementId && steps > 0) {
    window.HaloPlayGames.incrementAchievement(achievementId, steps);
  }
}
