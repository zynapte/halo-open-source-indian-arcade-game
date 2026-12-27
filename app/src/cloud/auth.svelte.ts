import { setTelemetryUser, track } from '../telemetry/analytics';
import { cloudConfigured } from './config';
import { appFlags } from './flags.svelte';
import { firebaseCredential } from './credential';
import { deleteAccount, type DeleteResult } from './delete-account';
import { firebase } from './firebase';
import { nativeProviders, requestCredential, type Provider } from './native-auth';

export interface CloudUser {
  uid: string;
  name: string | null;
  provider: Provider | null;
}

let user = $state<CloudUser | null>(null);
let busy = $state(false);
/** The first answer about who is signed in has arrived (so a saved account is not mistaken for a guest). */
let ready = $state(false);
let error = $state('');
const listeners = new Set<(next: CloudUser | null) => void>();

function providerOf(id: string | undefined): Provider | null {
  if (id === 'google.com') return 'google';
  return id === 'apple.com' ? 'apple' : null;
}

/**
 * Who is playing. With no account (or no Firebase set up) everyone is a guest: everything works offline and
 * nothing is sent anywhere. Signing in only adds the online leaderboards and coin sync.
 */
export const appAuth = {
  get user(): CloudUser | null {
    return user;
  },
  /** Firebase settings are present in this build. */
  get configured(): boolean {
    return cloudConfigured;
  },
  /** Sign-in methods this phone offers (none in a browser). */
  get providers(): Provider[] {
    return cloudConfigured && appFlags.login ? nativeProviders() : [];
  },
  get ready(): boolean {
    return ready;
  },
  get busy(): boolean {
    return busy;
  },
  get error(): string {
    return error;
  },
  /** Short reason code of the last failed sign-in, to show next to the message ("" when the person cancelled). */
  get errorCode(): string {
    if (error === 'canceled') return '';
    return (error.match(/auth\/[a-z-]+/)?.[0] ?? error).slice(0, 60);
  },

  subscribe(listener: (next: CloudUser | null) => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async init(): Promise<void> {
    const fb = await firebase();
    if (!fb) return;
    fb.authApi.onAuthStateChanged(fb.auth, (next) => {
      user = next
        ? {
            uid: next.uid,
            name: next.displayName,
            provider: providerOf(next.providerData[0]?.providerId),
          }
        : null;
      ready = true;
      setTelemetryUser(user?.uid ?? null);
      listeners.forEach((listener) => listener(user));
    });
  },

  async signIn(provider: Provider): Promise<boolean> {
    const fb = await firebase();
    if (!fb || !appFlags.login) {
      error = 'unavailable';
      return false;
    }
    busy = true;
    error = '';
    try {
      const credential = firebaseCredential(fb, provider, await requestCredential(provider));
      await fb.authApi.signInWithCredential(fb.auth, credential);
      track('login', { method: provider });
      return true;
    } catch (e) {
      console.error('sign-in failed', e);
      error = e instanceof Error ? e.message : 'failed';
      return false;
    } finally {
      busy = false;
    }
  },

  /** Permanently delete the account and its online data (asks the person to sign in once more). */
  async deleteAccount(boards: { gameId: string; mode: string }[]): Promise<DeleteResult> {
    const fb = await firebase();
    if (!fb || !user?.provider) return 'failed';
    busy = true;
    error = '';
    try {
      const result = await deleteAccount({ fb, provider: user.provider, boards });
      if (result === 'deleted') track('account_deleted', { method: user.provider });
      return result;
    } finally {
      busy = false;
    }
  },

  async signOut(): Promise<void> {
    const fb = await firebase();
    if (fb) await fb.authApi.signOut(fb.auth);
  },
};
