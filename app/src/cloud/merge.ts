import { calculateLevelProgress } from '@halo/game-utils';

/** What a side (this device, or the online account) holds that the player cares about. */
export interface Progress {
  xp: number;
  runs: number;
  /** Coins the player can spend. */
  coins: number;
  /** Coins ever earned. */
  earned: number;
}

export type Choice = 'device' | 'account';

export const EMPTY_PROGRESS: Progress = { xp: 0, runs: 0, coins: 0, earned: 0 };

export const hasProgress = (p: Progress): boolean => p.xp > 0 || p.runs > 0 || p.earned > 0;

export const levelOf = (p: Progress): number => calculateLevelProgress(p.xp).level;

/**
 * Only one progress can be kept. The player is asked when this device and the account both have progress, they
 * differ, and this device has not been linked to the account before (signing in again later is just a sync).
 */
export function needsChoice(input: {
  device: Progress;
  account: Progress;
  alreadyLinked: boolean;
}): boolean {
  const { device, account, alreadyLinked } = input;
  if (alreadyLinked || !hasProgress(device) || !hasProgress(account)) return false;
  return device.xp !== account.xp || device.coins !== account.coins || device.runs !== account.runs;
}

/**
 * What to do after sign-in. `ask`: both sides have different progress, the player picks. `account`: this device
 * has none, so it takes the account's. `sync`: anything else (a new account takes this device's progress).
 */
export function decide(input: {
  device: Progress;
  account: Progress | null;
  alreadyLinked: boolean;
}): 'ask' | 'account' | 'sync' {
  const { device, account, alreadyLinked } = input;
  if (!account) return 'sync';
  if (needsChoice({ device, account, alreadyLinked })) return 'ask';
  return !hasProgress(device) && hasProgress(account) ? 'account' : 'sync';
}
