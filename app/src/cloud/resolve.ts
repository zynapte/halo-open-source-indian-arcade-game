import { appCoins } from '../state/coins.svelte';
import { appGamification } from '../state/gamification.svelte';
import { appProfile } from '../state/profile.svelte';
import { eraseAccount, readAccount, type AccountProgress } from './account-data';
import { appAuth } from './auth.svelte';
import type { Who } from './data';
import type { Firebase } from './firebase';
import { appMerge } from './merge.svelte';
import { decide, type Choice, type Progress } from './merge';

export type Outcome = Choice | 'sync' | 'cancelled' | 'offline';

const NAME_MAX = 20;

const deviceProgress = (): Progress => ({
  xp: appGamification.totalXp,
  runs: appGamification.runsCount,
  coins: appCoins.balance,
  earned: appCoins.lifetimeEarned,
});

/** The signed-in name becomes the local profile's name (names the online boards show, 20 characters at most). */
async function nameProfile(name: string | null): Promise<void> {
  const next = (name ?? '')
    .replace(/[<>{}\\]/g, '')
    .trim()
    .slice(0, NAME_MAX);
  const current = appProfile.current;
  if (!next || next === current.nickname || !current.id) return;
  await appProfile.update(current.id, next, current.avatar).catch(() => {});
}

/** Carry out the choice: take the account's progress here, or wipe the account so this device's replaces it. */
async function apply(
  input: { fb: Firebase; me: Who; boards: { gameId: string; mode: string }[] },
  outcome: Outcome,
  account: AccountProgress | null,
): Promise<void> {
  if (!account) return;
  if (outcome === 'account') {
    appCoins.adoptAccount(input.me.uid, account.totals);
    await appGamification.adoptTotals(account.xp, account.runs);
  } else if (outcome === 'device') {
    await eraseAccount(input.fb, input.me.uid, input.boards).catch(() => {});
  }
}

/**
 * Decide whose progress this device keeps after sign-in. A brand-new account takes this device's progress, a new
 * device takes the account's, and when both have progress the player picks one: the other is replaced. Returns
 * what happened so the caller can sync.
 */
export async function resolveProgress(input: {
  fb: Firebase;
  me: Who;
  boards: { gameId: string; mode: string }[];
}): Promise<Outcome> {
  if (appCoins.linkedTo === input.me.uid) return 'sync';
  let account: AccountProgress | null;
  try {
    account = await readAccount(input.fb, input.me.uid);
  } catch {
    return 'offline';
  }
  const device = deviceProgress();
  const plan = decide({ device, account, alreadyLinked: false });
  let outcome: Outcome = plan === 'account' ? 'account' : 'sync';
  if (plan === 'ask' && account) {
    const choice = await appMerge.ask({ device, account });
    if (choice === 'cancel') return 'cancelled';
    outcome = choice;
  }
  await apply(input, outcome, account);
  await nameProfile(appAuth.user?.name ?? null);
  return outcome;
}
