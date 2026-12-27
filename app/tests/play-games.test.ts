import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  isPlayGamesAvailable,
  checkPlayGamesAuth,
  signInPlayGames,
  getPlayGamesPlayer,
  requestPlayGamesServerAccess,
  showPlayGamesLeaderboards,
  showPlayGamesAchievements,
  submitPlayGamesScore,
  unlockPlayGamesAchievement,
  incrementPlayGamesAchievement,
} from '../src/cloud/play-games';

interface MockWindow {
  HaloPlayGames?: Record<string, unknown>;
  __haloPlayGames?: { done(requestId: string, json: string): void };
}

describe('play-games wrapper', () => {
  let mockWin: MockWindow;

  beforeEach(() => {
    mockWin = {};
    vi.stubGlobal('window', mockWin);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports unavailable when bridge is missing', async () => {
    expect(isPlayGamesAvailable()).toBe(false);
    expect(await checkPlayGamesAuth()).toBe(false);
    await expect(signInPlayGames()).rejects.toThrow('unavailable');
  });

  it('checks authentication status via bridge', async () => {
    mockWin.HaloPlayGames = {
      isAvailable: () => true,
      checkAuthenticated: (id: string) => {
        mockWin.__haloPlayGames?.done(id, JSON.stringify({ authenticated: true }));
      },
    };

    expect(isPlayGamesAvailable()).toBe(true);
    const auth = await checkPlayGamesAuth();
    expect(auth).toBe(true);
  });

  it('signs in and returns player profile', async () => {
    const mockPlayer = {
      playerId: 'p12345',
      displayName: 'MasterChief',
      title: 'Hero',
      iconImageUri: 'https://example.com/icon.png',
      hiResImageUri: 'https://example.com/hi.png',
    };

    mockWin.HaloPlayGames = {
      isAvailable: () => true,
      signIn: (id: string) => {
        mockWin.__haloPlayGames?.done(id, JSON.stringify(mockPlayer));
      },
    };

    const res = await signInPlayGames();
    expect(res.playerId).toBe('p12345');
    expect(res.displayName).toBe('MasterChief');
  });

  it('handles bridge error responses correctly', async () => {
    mockWin.HaloPlayGames = {
      isAvailable: () => true,
      getCurrentPlayer: (id: string) => {
        mockWin.__haloPlayGames?.done(id, JSON.stringify({ error: 'Player signed out' }));
      },
    };

    await expect(getPlayGamesPlayer()).rejects.toThrow('Player signed out');
  });

  it('requests server auth code', async () => {
    mockWin.HaloPlayGames = {
      isAvailable: () => true,
      requestServerSideAccess: (clientId: string, force: boolean, id: string) => {
        expect(clientId).toBe('client-xyz');
        expect(force).toBe(true);
        mockWin.__haloPlayGames?.done(id, JSON.stringify({ serverAuthCode: 'auth-code-123' }));
      },
    };

    const code = await requestPlayGamesServerAccess('client-xyz', true);
    expect(code).toBe('auth-code-123');
  });

  it('forwards overlay calls and tracking', () => {
    const showLb = vi.fn();
    const submitSc = vi.fn();
    const showAch = vi.fn();
    const unlockAch = vi.fn();
    const incAch = vi.fn();

    mockWin.HaloPlayGames = {
      isAvailable: () => true,
      showLeaderboards: showLb,
      submitScore: submitSc,
      showAchievements: showAch,
      unlockAchievement: unlockAch,
      incrementAchievement: incAch,
    };

    showPlayGamesLeaderboards('lb-1');
    expect(showLb).toHaveBeenCalledWith('lb-1');

    submitPlayGamesScore('lb-1', 100);
    expect(submitSc).toHaveBeenCalledWith('lb-1', 100);

    showPlayGamesAchievements();
    expect(showAch).toHaveBeenCalled();

    unlockPlayGamesAchievement('ach-1');
    expect(unlockAch).toHaveBeenCalledWith('ach-1');

    incrementPlayGamesAchievement('ach-2', 5);
    expect(incAch).toHaveBeenCalledWith('ach-2', 5);
  });
});
