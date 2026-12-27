import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAdMobProvider, installNativeAds, type NativeAds } from '../src/ads/admob-provider';

function native(ready: boolean): NativeAds & { shown: string[] } {
  const shown: string[] = [];
  return { shown, isReady: () => ready, show: (id) => void shown.push(id) };
}

beforeEach(() => {
  vi.stubGlobal('window', {});
});

describe('admob provider', () => {
  it('resolves true when the viewer earns the reward', async () => {
    const ads = native(true);
    const provider = createAdMobProvider(ads);
    const result = provider.showRewarded();
    window.__haloAds?.done(ads.shown[0]!, true, '');
    await expect(result).resolves.toBe(true);
  });

  it('resolves false when the ad is closed early', async () => {
    const ads = native(true);
    const result = createAdMobProvider(ads).showRewarded();
    window.__haloAds?.done(ads.shown[0]!, false, '');
    await expect(result).resolves.toBe(false);
  });

  it('does not show anything when no ad is loaded', async () => {
    const ads = native(false);
    await expect(createAdMobProvider(ads).showRewarded()).resolves.toBe(false);
    expect(ads.shown).toHaveLength(0);
  });

  it('gives up if the native side never answers', async () => {
    vi.useFakeTimers();
    const result = createAdMobProvider(native(true), 1000).showRewarded();
    vi.advanceTimersByTime(1001);
    await expect(result).resolves.toBe(false);
    vi.useRealTimers();
  });

  it('ignores answers for other requests', async () => {
    vi.useFakeTimers();
    const ads = native(true);
    const result = createAdMobProvider(ads, 1000).showRewarded();
    window.__haloAds?.done('ad-999', true, '');
    vi.advanceTimersByTime(1001);
    await expect(result).resolves.toBe(false);
    vi.useRealTimers();
  });
});

describe('installNativeAds', () => {
  it('only switches provider when the Android bridge exists', () => {
    const use = vi.fn();
    expect(installNativeAds(use)).toBe(false);
    vi.stubGlobal('window', { HaloAds: native(true) });
    expect(installNativeAds(use)).toBe(true);
    expect(use).toHaveBeenCalledTimes(1);
  });
});
