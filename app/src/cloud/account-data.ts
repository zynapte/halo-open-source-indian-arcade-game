import type { Firebase } from './firebase';
import { boardId, coinBalance, type CoinTotals } from './schema';
import type { Progress } from './merge';

export interface AccountProgress extends Progress {
  totals: CoinTotals;
}

const num = (value: unknown): number => (typeof value === 'number' ? value : 0);

/** What the account holds, or null when it is new. Needs a connection: throws when offline. */
export async function readAccount(fb: Firebase, uid: string): Promise<AccountProgress | null> {
  const { doc, getDocFromServer } = fb.fs;
  const [user, central] = await Promise.all([
    getDocFromServer(doc(fb.db, 'users', uid)),
    getDocFromServer(doc(fb.db, 'central', uid)),
  ]);
  if (!user.exists() && !central.exists()) return null;
  const coins = (user.data()?.['coins'] ?? {}) as Record<string, unknown>;
  const totals = { earned: num(coins['earned']), spent: num(coins['spent']) };
  const stats = central.data() ?? {};
  return {
    xp: num(stats['xp']),
    runs: num(stats['runs']),
    coins: coinBalance(totals),
    earned: totals.earned,
    totals,
  };
}

/** Delete everything the account holds online (the player chose this device's progress instead). */
export async function eraseAccount(
  fb: Firebase,
  uid: string,
  boards: { gameId: string; mode: string }[],
): Promise<void> {
  const { doc, deleteDoc } = fb.fs;
  const refs = [
    doc(fb.db, 'users', uid),
    doc(fb.db, 'central', uid),
    ...boards.map((b) => doc(fb.db, 'boards', boardId(b.gameId, b.mode), 'entries', uid)),
  ];
  await Promise.all(refs.map((ref) => deleteDoc(ref)));
}
