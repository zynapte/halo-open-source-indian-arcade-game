import { eraseAccount } from './account-data';
import { firebaseCredential } from './credential';
import type { Firebase } from './firebase';
import { requestCredential, type NativeCredential, type Provider } from './native-auth';

export type DeleteResult = 'deleted' | 'cancelled' | 'failed';

export interface DeleteInput {
  fb: Firebase;
  provider: Provider;
  boards: { gameId: string; mode: string }[];
  /** Asks the phone to sign in again. Injectable for tests. */
  ask?: (provider: Provider) => Promise<NativeCredential>;
}

/**
 * Delete the signed-in account for good: sign in again (Firebase requires a recent login), erase the online data,
 * revoke Apple's token (App Review guideline 5.1.1(v)), then delete the Firebase user. The online data goes first
 * because it can only be written while the account still exists. Progress on this device is left alone.
 */
export async function deleteAccount(input: DeleteInput): Promise<DeleteResult> {
  const { fb, provider, boards, ask = requestCredential } = input;
  const user = fb.auth.currentUser;
  if (!user) return 'failed';
  try {
    const fresh = await ask(provider);
    await fb.authApi.reauthenticateWithCredential(user, firebaseCredential(fb, provider, fresh));
    await eraseAccount(fb, user.uid, boards);
    if (provider === 'apple' && fresh.authorizationCode)
      await fb.authApi.revokeAccessToken(fb.auth, fresh.authorizationCode);
    await fb.authApi.deleteUser(user);
    return 'deleted';
  } catch (e) {
    console.error('account deletion failed', e);
    return e instanceof Error && e.message === 'canceled' ? 'cancelled' : 'failed';
  }
}
