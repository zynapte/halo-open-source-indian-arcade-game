import { afterEach, describe, expect, it, vi } from 'vitest';
import { isBackSwipe, isIos } from '../src/state/edge-back';

describe('edge swipe', () => {
  const swipe = (x0: number, x1: number, dy = 0, rtl = false): boolean =>
    isBackSwipe({ x: x0, y: 300 }, { x: x1, y: 300 + dy }, 390, rtl);

  it('goes back only for a sideways swipe from the leading edge', () => {
    expect(swipe(5, 150)).toBe(true);
    expect(swipe(100, 250)).toBe(false);
    expect(swipe(5, 40)).toBe(false);
    expect(swipe(5, 90, 200)).toBe(false);
  });

  it('mirrors for right-to-left languages', () => {
    expect(swipe(385, 250, 0, true)).toBe(true);
    expect(swipe(5, 150, 0, true)).toBe(false);
  });

  it('recognises iPhone and iPad', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 15)', 5)).toBe(false);
  });
});

describe('nav on iOS', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('walks its own stack and lets a game hold the player', async () => {
    const history = { pushState: vi.fn(), go: vi.fn() };
    vi.stubGlobal('history', history);
    vi.stubGlobal('navigator', { userAgent: 'iPhone', maxTouchPoints: 5 });
    vi.resetModules();
    const { nav } = await import('../src/state/nav.svelte');
    nav.goTo('shop');
    nav.openGame('snake');
    nav.setBackGuard(() => true);
    nav.systemBack();
    expect(nav.screen).toBe('game');
    nav.setBackGuard(null);
    nav.systemBack();
    expect(nav.screen).toBe('shop');
    nav.back();
    expect(nav.screen).toBe('launcher');
    expect(history.pushState).not.toHaveBeenCalled();
    expect(history.go).not.toHaveBeenCalled();
  });
});
