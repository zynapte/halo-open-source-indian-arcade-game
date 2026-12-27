import { describe, expect, it } from 'vitest';
import { adService } from '../src/ads/ad-service';

describe('ad service', () => {
  it('offers no ad until a native provider is installed', async () => {
    expect(adService.available).toBe(false);
    await expect(adService.showRewarded()).resolves.toBe(false);
  });

  it('offers ads with a provider, except in the ad-free week', async () => {
    adService.setProvider({ showRewarded: () => Promise.resolve(true) });
    expect(adService.available).toBe(true);
    await expect(adService.showRewarded()).resolves.toBe(true);
    adService.setAdFree(() => true);
    expect(adService.available).toBe(false);
    await expect(adService.showRewarded()).resolves.toBe(false);
  });
});
