/**
 * Bridges the Android app puts on the page for Firebase Analytics / Crashlytics (HaloFirebase) and for
 * notifications (HaloNotify). In a browser, in a build without google-services.json, or on a platform without
 * them, every call here quietly does nothing.
 */
interface FirebaseNative {
  available(): boolean;
  logEvent(name: string, paramsJson: string): void;
  setUserId(id: string): void;
  setUserProperty(name: string, value: string): void;
  setCollectionEnabled(on: boolean): void;
  recordError(message: string, stack: string): void;
  flags(): string;
  refreshFlags(): void;
}

interface NotifyNative {
  granted(): boolean;
  requestPermission(): void;
  schedule(id: number, atMs: number, title: string, body: string): void;
  cancel(id: number): void;
  subscribeTopic(topic: string, on: boolean): void;
}

declare global {
  interface Window {
    HaloFirebase?: FirebaseNative;
    HaloNotify?: NotifyNative;
    __haloNotify?: { permission(granted: boolean): void };
  }
}

const ASK_TIMEOUT_MS = 60_000;
let waiting: ((granted: boolean) => void) | null = null;

if (typeof window !== 'undefined') {
  window.__haloNotify = { permission: (granted) => waiting?.(granted) };
}

export const firebaseNative = (): FirebaseNative | null =>
  typeof window !== 'undefined' && window.HaloFirebase?.available() ? window.HaloFirebase : null;

export const notifyNative = (): NotifyNative | null =>
  typeof window === 'undefined' ? null : (window.HaloNotify ?? null);

/** Run an optional native call. A failure inside Firebase or the notifier must never break the app or loop into the error reporter. */
export function quietly(run: () => void): void {
  try {
    run();
  } catch {
    // optional feature unavailable
  }
}

/** True when this phone can show notifications (the Android app). */
export const canNotify = (): boolean => notifyNative() !== null;

/** Ask the player for permission to notify (a system prompt on Android 13+). Resolves to the answer. */
export function askNotificationPermission(): Promise<boolean> {
  const native = notifyNative();
  if (!native) return Promise.resolve(false);
  if (native.granted()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = setTimeout(() => finish(native.granted()), ASK_TIMEOUT_MS);
    const finish = (granted: boolean): void => {
      clearTimeout(timer);
      waiting = null;
      resolve(granted);
    };
    waiting = finish;
    native.requestPermission();
  });
}
