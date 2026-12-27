import { firebaseNative, quietly } from '../telemetry/native';

/**
 * Remote switches, set in the Firebase console (Remote Config, parameters `login_enabled` and
 * `leaderboard_enabled`). Both are on unless switched off. The last answer is kept on the phone, so a switch
 * still holds offline; a build or browser without Firebase leaves both on.
 */
interface Flags {
  login: boolean;
  leaderboard: boolean;
  /** Game ids, best first, when the home screen order is controlled remotely; null for the default random order. */
  gamesOrder: string[] | null;
}

const STORE_KEY = 'halo.remoteFlags';
const ON: Flags = { login: true, leaderboard: true, gamesOrder: null };

let flags = $state<Flags>({ ...ON });

/** "snake,tetris,memory" -> ["snake","tetris","memory"]; null when the switch is off or the list is empty. */
function parseOrder(enabled: boolean, list: unknown): string[] | null {
  if (!enabled || typeof list !== 'string') return null;
  const ids = list
    .split(',')
    .map((id) => id.trim())
    .filter((id) => /^[A-Za-z0-9-]+$/.test(id));
  return ids.length > 0 ? ids : null;
}

/** Read `{"login_enabled":false,...}`; anything missing or malformed counts as on. */
export function parseFlags(json: string | null | undefined): Flags {
  if (!json) return { ...ON };
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    return {
      login: raw['login_enabled'] !== false,
      leaderboard: raw['leaderboard_enabled'] !== false,
      gamesOrder: parseOrder(raw['games_order_enabled'] === true, raw['games_order']),
    };
  } catch {
    return { ...ON };
  }
}

function remember(json: string): void {
  try {
    localStorage.setItem(STORE_KEY, json);
  } catch {
    // storage unavailable: fine
  }
}

function recall(): string | null {
  try {
    return localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
}

declare global {
  interface Window {
    __haloFlags?: { done(json: string): void };
  }
}

export const appFlags = {
  /** New sign-ins allowed. */
  get login(): boolean {
    return flags.login;
  },
  /** Online leaderboards (reading and sending scores) allowed. */
  get leaderboard(): boolean {
    return flags.leaderboard;
  },

  /** Game ids to show first on the home screen, best first; null keeps the random order. */
  get gamesOrder(): string[] | null {
    return flags.gamesOrder;
  },

  init(): void {
    flags = parseFlags(recall());
    const native = firebaseNative();
    if (!native) return;
    window.__haloFlags = {
      done: (json) => {
        flags = parseFlags(json);
        remember(json);
      },
    };
    quietly(() => {
      const now = native.flags();
      flags = parseFlags(now);
      remember(now);
    });
    quietly(() => native.refreshFlags());
  },
};
