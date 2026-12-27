/**
 * Rewarded-ad boundary. Screens call `adService.showRewarded()` and show an ad button only while
 * `adService.available` is true. A provider exists only when the native app was built with ads on
 * (HALO_ADMOB=true); see docs/services/ads.md.
 */
export interface AdProvider {
  /** Resolves true only when the viewer earned the reward. */
  showRewarded(): Promise<boolean>;
}

let provider: AdProvider | null = null;
/** True while the player is in the ad-free welcome week: no ad of any kind is offered. */
let adFree: () => boolean = () => false;

export const adService = {
  /** Whether an "watch an ad" button should be shown at all. */
  get available(): boolean {
    return provider !== null && !adFree();
  },
  setProvider(next: AdProvider | null): void {
    provider = next;
  },
  /** Tell the service when ads must stay off (the first 7 days). */
  setAdFree(check: () => boolean): void {
    adFree = check;
  },
  get adFree(): boolean {
    return adFree();
  },
  /** Resolves false, without showing anything, when no ad may be offered. */
  showRewarded: (): Promise<boolean> =>
    provider && !adFree() ? provider.showRewarded() : Promise.resolve(false),
};
