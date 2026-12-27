/**
 * The online data model, kept free of any Firebase import so the rules can be tested and reasoned about alone.
 *
 * Collections (see firestore.rules):
 * - users/{uid}                    { coins: { earned, spent }, updatedAt }
 * - boards/{gameId__mode}/entries/{uid}  { nickname, avatar, score, value, updatedAt }
 * - central/{uid}                  { nickname, avatar, xp, runs, updatedAt }
 */

export type ScoreDirection = 'higher' | 'lower';

/** One board per game and mode. */
export const boardId = (gameId: string, mode: string): string => `${gameId}__${mode}`;

/**
 * Boards sort on one number where bigger is always better, so lower-is-better scores (times) are stored negated.
 * This also lets the security rules accept "only replace with a better value" for every game.
 */
export const rankValue = (score: number, direction: ScoreDirection): number =>
  direction === 'lower' ? -score : score;

export const scoreFromValue = (value: number, direction: ScoreDirection): number =>
  direction === 'lower' ? -value : value;

export interface BoardEntry {
  uid: string;
  nickname: string;
  avatar: string;
  score: number;
}

export interface CentralEntry {
  uid: string;
  nickname: string;
  avatar: string;
  xp: number;
  runs: number;
}

/** Coin totals only ever grow: the balance is what was earned minus what was spent. */
export interface CoinTotals {
  earned: number;
  spent: number;
}

export const coinBalance = (totals: CoinTotals): number =>
  Math.max(0, totals.earned - totals.spent);

/** Coin changes made on this device that the account has not seen yet. */
export interface CoinPending {
  earn: number;
  spend: number;
  /** The account these changes were last pushed to (guest progress joins an account once). */
  linkedUid: string | null;
}

export const EMPTY_PENDING: CoinPending = { earn: 0, spend: 0, linkedUid: null };

/**
 * First time a device signs in to an account, the coins already earned as a guest are added to it.
 * (Signing in again later on the same device must not count them twice, hence `linkedUid`.)
 */
export function linkGuestCoins(
  pending: CoinPending,
  uid: string,
  guest: { lifetimeEarned: number; balance: number },
): CoinPending {
  if (pending.linkedUid === uid) return pending;
  const spent = Math.max(0, guest.lifetimeEarned - guest.balance);
  return {
    earn: pending.earn + guest.lifetimeEarned,
    spend: pending.spend + spent,
    linkedUid: uid,
  };
}

/** The local balance after the account totals arrived: account balance plus anything changed since the push. */
export function balanceAfterSync(
  cloud: CoinTotals,
  pushed: { earn: number; spend: number },
  nowPending: CoinPending,
): number {
  const newEarn = nowPending.earn - pushed.earn;
  const newSpend = nowPending.spend - pushed.spend;
  return Math.max(0, coinBalance(cloud) + newEarn - newSpend);
}

/** Keep only the best score per board while the player is offline or signed out. */
export function keepBest(
  pending: Record<string, { score: number; direction: ScoreDirection }>,
  board: string,
  next: { score: number; direction: ScoreDirection },
): Record<string, { score: number; direction: ScoreDirection }> {
  const old = pending[board];
  const better =
    !old || rankValue(next.score, next.direction) > rankValue(old.score, old.direction);
  return better ? { ...pending, [board]: next } : pending;
}
