import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { cloudConfigured, firebaseConfig } from './config';

type AuthModule = typeof import('firebase/auth');
type FirestoreModule = typeof import('firebase/firestore');

export interface Firebase {
  auth: Auth;
  db: Firestore;
  authApi: AuthModule;
  fs: FirestoreModule;
}

let loading: Promise<Firebase | null> | null = null;

async function load(): Promise<Firebase> {
  const [{ initializeApp }, authApi, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(firebaseConfig);
  // The local cache keeps reads and queued writes working offline, across app restarts.
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache() });
  // Not getAuth(): it also loads the popup/redirect helpers, which stall sign-in inside the iOS web view
  // (tauri:// origin). Sign-in comes from the phone's own sheet, so they are never needed.
  const auth = authApi.initializeAuth(app, {
    persistence: [authApi.indexedDBLocalPersistence, authApi.browserLocalPersistence],
  });
  return { auth, db, authApi, fs };
}

/**
 * Firebase, loaded on first use so the offline app never pays for it. Resolves to null when the app has no
 * Firebase settings or the SDK cannot start; callers then simply stay in guest mode.
 */
export function firebase(): Promise<Firebase | null> {
  if (!cloudConfigured) return Promise.resolve(null);
  loading ??= load().catch(() => null);
  return loading;
}
