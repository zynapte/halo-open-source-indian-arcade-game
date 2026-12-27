import type { AdProvider } from './ad-service';

/** The rewarded-ad bridge the native app adds to the page (AdBridge.kt on Android, AdBridge.swift on iOS). */
export interface NativeAds {
  isReady(): boolean;
  show(requestId: string): void;
  /** iOS only: consent and SDK start wait until the page is up. Android starts from the activity. */
  start?(): void;
}

interface AdResultSink {
  done(requestId: string, earned: boolean, error: string): void;
}

declare global {
  interface Window {
    HaloAds?: NativeAds;
    __haloAds?: AdResultSink;
  }
}

/** Safety net: if the native side never answers, give up instead of leaving the player stuck. */
const NO_ANSWER_MS = 180_000;

/** Rewarded ads through AdMob. Resolves true only when the viewer earned the reward. */
export function createAdMobProvider(native: NativeAds, timeoutMs = NO_ANSWER_MS): AdProvider {
  const pending = new Map<string, (earned: boolean) => void>();
  let counter = 0;
  window.__haloAds = {
    done(requestId, earned) {
      pending.get(requestId)?.(earned);
    },
  };
  return {
    showRewarded: () =>
      new Promise<boolean>((resolve) => {
        if (!native.isReady()) return resolve(false);
        counter += 1;
        const id = `ad-${counter}`;
        const finish = (earned: boolean): void => {
          clearTimeout(timer);
          pending.delete(id);
          resolve(earned);
        };
        const timer = setTimeout(() => finish(false), timeoutMs);
        pending.set(id, finish);
        native.show(id);
      }),
  };
}

/** Offer ads only inside a native app that was built with them; nowhere else. */
export function installNativeAds(use: (provider: AdProvider) => void): boolean {
  if (typeof window === 'undefined' || !window.HaloAds) return false;
  use(createAdMobProvider(window.HaloAds));
  window.HaloAds.start?.();
  return true;
}
