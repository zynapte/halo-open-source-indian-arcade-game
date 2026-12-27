import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A web view whose history never answers with `popstate` (the failure seen on iOS). */
function silentHistory(): void {
  vi.stubGlobal('history', { pushState: vi.fn(), go: vi.fn(), back: vi.fn() });
  vi.stubGlobal('window', { addEventListener: vi.fn() });
}

describe('nav back without popstate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    silentHistory();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('still leaves the screen', async () => {
    const { nav } = await import('../src/state/nav.svelte');
    nav.goTo('settings');
    expect(nav.screen).toBe('settings');
    nav.back();
    vi.advanceTimersByTime(300);
    expect(nav.screen).toBe('launcher');
  });

  it('home drops every screen at once', async () => {
    const { nav } = await import('../src/state/nav.svelte');
    nav.goTo('shop');
    nav.openGame('snake');
    nav.home();
    vi.advanceTimersByTime(300);
    expect(nav.screen).toBe('launcher');
  });

  it('back from a nested screen lands on the one below', async () => {
    const { nav } = await import('../src/state/nav.svelte');
    nav.goTo('shop');
    nav.openLeaderboard('snake');
    nav.back();
    vi.advanceTimersByTime(300);
    expect(nav.screen).toBe('shop');
  });
});
