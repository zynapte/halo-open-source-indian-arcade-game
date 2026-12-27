import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game, GameContext, GameManifest, LivesMode, RunRecords } from '@halo/game-sdk';
import { GameSession, type SessionServices } from '../src';

const fakeRoot = (): HTMLElement =>
  ({ getBoundingClientRect: () => ({ width: 390, height: 844 }) }) as unknown as HTMLElement;

beforeEach(() => {
  vi.stubGlobal('window', new EventTarget());
});

const manifest: GameManifest = {
  id: 'test-game',
  name: 'Test Game',
  tagline: 'Just a test',
  category: 'arcade',
  version: '1.0.0',
  sdkVersion: '^1.0.0',
  icon: 'game',
  accent: '#7C5CFF',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'normal', name: 'Normal' },
    { id: 'daily', name: 'Daily' },
  ],
  tier: 'free',
  status: 'live',
};

function fakeRecords(overrides: Partial<RunRecords> = {}): RunRecords {
  return {
    submitScore: vi.fn().mockResolvedValue({ id: 1, isPersonalBest: true, previousBest: null }),
    incrementStat: vi.fn().mockResolvedValue(undefined),
    saveState: vi.fn().mockResolvedValue(undefined),
    loadState: vi.fn().mockResolvedValue(null),
    clearState: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function fakeServices(records: RunRecords = fakeRecords()): SessionServices {
  return {
    input: { on: vi.fn(() => () => {}), setEnabled: vi.fn(), dispose: vi.fn() },
    audio: {
      load: vi.fn(),
      play: vi.fn(),
      playTone: vi.fn(),
      music: vi.fn(),
      stopAll: vi.fn(),
      suspend: vi.fn(),
      resumeContext: vi.fn(),
    },
    haptics: { play: vi.fn() },
    storage: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
    scores: { best: vi.fn(), history: vi.fn() },
    records,
    profile: { id: 'p1', nickname: 'Tester', avatar: '🎮' },
    logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  };
}

interface Harness {
  session: GameSession;
  game: Game;
  services: SessionServices;
  context: () => GameContext;
}

function harness(
  options: {
    mode?: string;
    game?: Partial<Game>;
    records?: RunRecords;
    livesMode?: LivesMode;
    withLives?: boolean;
  } = {},
): Harness {
  let captured: GameContext | null = null;
  const game: Game = {
    mount: vi.fn(async (ctx: GameContext) => {
      captured = ctx;
    }),
    start: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    restart: vi.fn(),
    destroy: vi.fn(),
    ...options.game,
  };
  const services = fakeServices(options.records);
  const gameManifest = options.withLives ? { ...manifest, lives: { base: 3 } } : manifest;
  const session = new GameSession({
    entry: {
      manifest: gameManifest,
      load: async () => ({ manifest: gameManifest, createGame: () => game }),
    },
    mode: options.mode ?? 'normal',
    livesMode: options.livesMode,
    services,
    root: fakeRoot(),
  });
  const context = (): GameContext => {
    if (!captured) throw new Error('game not mounted');
    return captured;
  };
  return { session, game, services, context };
}

const result = { score: 42, durationMs: 5000, mode: 'normal', seed: 'abc' };
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('GameSession transitions', () => {
  it('goes idle → loading → ready → playing', async () => {
    const { session, game } = harness();
    const states: string[] = [];
    session.subscribe((snapshot) => states.push(snapshot.state));
    await session.open();
    session.start({ resume: false });
    expect(states).toEqual(['idle', 'loading', 'ready', 'playing']);
    expect(game.start).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'normal', resume: false }),
    );
  });

  it('pauses and resumes the game, input and audio', async () => {
    const { session, game, services } = harness();
    await session.open();
    session.start({ resume: false });
    session.pause();
    expect(session.state).toBe('paused');
    expect(game.pause).toHaveBeenCalled();
    expect(services.input.setEnabled).toHaveBeenLastCalledWith(false);
    expect(services.audio.suspend).toHaveBeenCalled();
    session.resume();
    expect(session.state).toBe('playing');
    expect(services.input.setEnabled).toHaveBeenLastCalledWith(true);
  });

  it('treats a second pause() as a no-op', async () => {
    const { session, game } = harness();
    await session.open();
    session.start({ resume: false });
    session.pause();
    session.pause();
    expect(game.pause).toHaveBeenCalledTimes(1);
  });

  it('restarts with a new seed', async () => {
    const { session, game } = harness();
    await session.open();
    session.start({ resume: false });
    session.restart();
    expect(game.restart).toHaveBeenCalledWith({ seed: expect.any(String) });
    expect(session.state).toBe('playing');
  });

  it('uses the same seed all day in daily mode', async () => {
    const { session, game } = harness({ mode: 'daily' });
    await session.open();
    session.start({ resume: false });
    session.restart();
    const [{ seed: first }] = (game.start as ReturnType<typeof vi.fn>).mock.calls[0] ?? [{}];
    expect(first).toMatch(/^test-game:\d{4}-\d{2}-\d{2}$/);
    expect(game.restart).toHaveBeenCalledWith({ seed: first });
  });
});

describe('GameSession scoring', () => {
  it('submits exactly once and records stats and clears saved state', async () => {
    const records = fakeRecords();
    const { session, context } = harness({ records });
    await session.open();
    session.start({ resume: false });
    context().report.gameOver(result);
    context().report.gameOver(result);
    context().report.gameOver({ ...result });
    await flush();
    expect(records.submitScore).toHaveBeenCalledTimes(1);
    expect(records.submitScore).toHaveBeenCalledWith(
      expect.objectContaining({ score: 42, direction: 'higher' }),
    );
    expect(records.incrementStat).toHaveBeenCalledWith('plays', 1);
    expect(records.incrementStat).toHaveBeenCalledWith('play_ms', 5000);
    expect(records.clearState).toHaveBeenCalledTimes(1);
    expect(session.state).toBe('gameover');
  });

  it('exposes personal best and ignores gameOver while paused', async () => {
    const { session, context } = harness();
    let last = { isPersonalBest: false, score: 0 };
    session.subscribe((snapshot) => (last = snapshot));
    await session.open();
    session.start({ resume: false });
    context().report.score(7);
    expect(last.score).toBe(7);
    session.pause();
    context().report.gameOver(result);
    expect(session.state).toBe('paused');
    session.resume();
    context().report.gameOver(result);
    await flush();
    expect(last.isPersonalBest).toBe(true);
  });
});

describe('GameSession saving and Continue', () => {
  it('saves serialized state on pause', async () => {
    const records = fakeRecords();
    const { session } = harness({ records, game: { serialize: () => ({ n: 1 }) } });
    await session.open();
    session.start({ resume: false });
    session.pause();
    expect(records.saveState).toHaveBeenCalledWith(
      expect.objectContaining({ stateJson: '{"n":1}' }),
    );
  });

  it('skips saving when serialize returns null', async () => {
    const records = fakeRecords();
    const { session } = harness({ records, game: { serialize: () => null } });
    await session.open();
    session.start({ resume: false });
    session.pause();
    expect(records.saveState).not.toHaveBeenCalled();
  });

  it('saves when exiting mid-run', async () => {
    const records = fakeRecords();
    const { session } = harness({ records, game: { serialize: () => ({ n: 2 }) } });
    await session.open();
    session.start({ resume: false });
    await session.exit();
    expect(records.saveState).toHaveBeenCalledTimes(1);
  });

  it('offers Continue and restores before resuming', async () => {
    const saved = { mode: 'normal', seed: 'saved-seed', stateJson: '{"n":9}' };
    const records = fakeRecords({ loadState: vi.fn().mockResolvedValue(saved) });
    const restore = vi.fn();
    const { session, game } = harness({ records, game: { restore } });
    let available = false;
    let savedMode: string | undefined;
    session.subscribe((snapshot) => {
      available = snapshot.savedStateAvailable;
      savedMode = snapshot.savedRunMode;
    });
    await session.open();
    expect(available).toBe(true);
    expect(savedMode).toBe('normal');
    session.start({ resume: true });
    expect(restore).toHaveBeenCalledWith({ n: 9 });
    expect(game.start).toHaveBeenCalledWith({ mode: 'normal', seed: 'saved-seed', resume: true });
  });
});

describe('GameSession error handling', () => {
  it('keeps the score a resumed game reports from inside start()', async () => {
    let report: GameContext['report'] | null = null;
    const { session } = harness({
      game: {
        mount: async (ctx: GameContext) => {
          report = ctx.report;
        },
        start: () => report?.score(57),
      },
    });
    await session.open();
    session.start({ resume: false });
    let shown = -1;
    session.subscribe((snap) => (shown = snap.score));
    expect(shown).toBe(57);
  });

  it('no longer offers Continue in the snapshot that announces playing', async () => {
    const saved = {
      gameId: 'test-game',
      mode: 'normal',
      seed: 's',
      stateJson: '{}',
      updatedAt: 0,
    };
    const { session } = harness({
      records: fakeRecords({ loadState: vi.fn().mockResolvedValue(saved) }),
    });
    await session.open();
    let offered: boolean | null = null;
    session.subscribe((snap) => {
      if (snap.state === 'playing') offered = snap.savedStateAvailable;
    });
    session.start({ resume: true });
    expect(offered).toBe(false);
  });

  it('moves to error when the module fails to load', async () => {
    const services = fakeServices();
    const session = new GameSession({
      entry: { manifest, load: () => Promise.reject(new Error('boom')) },
      mode: 'normal',
      services,
      root: fakeRoot(),
    });
    let message: string | null = null;
    session.subscribe((snapshot) => (message = snapshot.errorMessage));
    await session.open();
    expect(session.state).toBe('error');
    expect(message).toBe('boom');
  });

  it('catches a throwing game call and destroys the game', async () => {
    const { session, game } = harness({
      game: {
        pause: () => {
          throw new Error('pause failed');
        },
      },
    });
    await session.open();
    session.start({ resume: false });
    session.pause();
    expect(session.state).toBe('error');
    expect(game.destroy).toHaveBeenCalled();
  });

  it('catches errors thrown from the game’s own timers', async () => {
    const { session } = harness();
    await session.open();
    session.start({ resume: false });
    window.dispatchEvent(Object.assign(new Event('error'), { error: new Error('frame crash') }));
    expect(session.state).toBe('error');
  });

  it('keeps destroy idempotent and stops notifying after exit', async () => {
    const { session, game } = harness();
    const listener = vi.fn();
    await session.open();
    session.subscribe(listener);
    await session.exit();
    await session.exit();
    listener.mockClear();
    session.pause();
    expect(listener).not.toHaveBeenCalled();
    expect(game.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('Viewport safe area', () => {
  it('reports zero insets outside a browser', async () => {
    const { Viewport } = await import('../src/viewport');
    const viewport = new Viewport({} as HTMLElement);
    expect(viewport.safeArea()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });
});

describe('GameSession revive', () => {
  it('continues a finished run from an earlier moment, restoring the saved state and score', async () => {
    vi.useFakeTimers();
    try {
      const saved: unknown[] = [];
      let step = 0;
      const { session, game, context } = harness({
        game: {
          serialize: vi.fn(() => ({ step: ++step })),
          restore: vi.fn((state: unknown) => saved.push(state)),
        },
      });
      await session.open();
      session.start({ resume: false });
      context().report.score(10);
      vi.advanceTimersByTime(12_000);
      context().report.gameOver({ ...result, score: 99 });
      expect(session.state).toBe('gameover');
      let seen = false;
      session.subscribe((s) => (seen = s.canRevive));
      expect(seen).toBe(true);
      session.revive();
      expect(session.state).toBe('playing');
      expect(game.start).toHaveBeenLastCalledWith(expect.objectContaining({ resume: true }));
      expect(saved).toHaveLength(1);
      // About 4 seconds before the end: not the last snapshot, not the first.
      expect((saved[0] as { step: number }).step).toBeGreaterThan(1);
      expect((saved[0] as { step: number }).step).toBeLessThan(step);
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers nothing to continue for a game that cannot save, or when it has not ended', async () => {
    const { session } = harness();
    await session.open();
    session.start({ resume: false });
    let canRevive = true;
    session.subscribe((s) => (canRevive = s.canRevive));
    expect(canRevive).toBe(false);
    session.revive();
    expect(session.state).toBe('playing');
  });
});

describe('GameSession revive limit', () => {
  const endRun = async (livesMode: LivesMode) => {
    const h = harness({
      livesMode,
      withLives: true,
      game: { serialize: vi.fn(() => ({})), restore: vi.fn() },
    });
    let canRevive = false;
    await h.session.open();
    h.session.subscribe((s) => (canRevive = s.canRevive));
    h.session.start({ resume: false });
    const die = (): void => {
      vi.advanceTimersByTime(3_000);
      h.context().report.gameOver({ ...result });
    };
    die();
    return { ...h, die, canRevive: () => canRevive };
  };

  it('allows one revive per run and resets on restart', async () => {
    vi.useFakeTimers();
    try {
      const run = await endRun('standard');
      expect(run.canRevive()).toBe(true);
      run.session.revive();
      run.die();
      expect(run.canRevive()).toBe(false);
      run.session.revive();
      expect(run.session.state).toBe('gameover');
      run.session.restart();
      run.die();
      expect(run.canRevive()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers none in Relaxed', async () => {
    vi.useFakeTimers();
    try {
      expect((await endRun('relaxed')).canRevive()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('GameSession lives modes', () => {
  it('passes the lives mode only to games that declare lives', async () => {
    const plain = harness({ livesMode: 'hardcore' });
    await plain.session.open();
    plain.session.start({ resume: false });
    expect(plain.game.start).toHaveBeenCalledWith(
      expect.not.objectContaining({ livesMode: expect.anything() }),
    );
    const lives = harness({ livesMode: 'hardcore', withLives: true });
    await lives.session.open();
    lives.session.start({ resume: false });
    expect(lives.game.start).toHaveBeenCalledWith(
      expect.objectContaining({ livesMode: 'hardcore' }),
    );
  });

  it('files Hardcore on its own board, Standard on the normal one and Relaxed nowhere', async () => {
    const modes: [LivesMode, string | null][] = [
      ['standard', 'normal'],
      ['hardcore', 'normal.hardcore'],
      ['relaxed', null],
    ];
    for (const [livesMode, board] of modes) {
      const records = fakeRecords();
      const { session, context } = harness({ records, livesMode, withLives: true });
      await session.open();
      session.start({ resume: false });
      context().report.gameOver(result);
      await flush();
      if (board)
        expect(records.submitScore).toHaveBeenCalledWith(expect.objectContaining({ mode: board }));
      else expect(records.submitScore).not.toHaveBeenCalled();
      expect(records.incrementStat).toHaveBeenCalledWith('plays', 1);
    }
  });

  it('saves the lives mode with the run and resumes with it, whatever the picker says now', async () => {
    const saved: { mode: string; seed: string; stateJson: string }[] = [];
    const records = fakeRecords({ saveState: vi.fn(async (run) => void saved.push(run)) });
    const first = harness({
      records,
      livesMode: 'hardcore',
      withLives: true,
      game: { serialize: () => ({ n: 1 }) },
    });
    await first.session.open();
    first.session.start({ resume: false });
    first.session.pause();
    expect(saved[0]?.mode).toBe('normal~hardcore');

    const resumed = harness({
      records: fakeRecords({ loadState: vi.fn().mockResolvedValue(saved[0]) }),
      livesMode: 'relaxed',
      withLives: true,
      game: { restore: vi.fn() },
    });
    let snapshotMode: string | undefined;
    let savedMode: string | undefined;
    resumed.session.subscribe((s) => {
      snapshotMode = s.livesMode;
      savedMode = s.savedRunMode;
    });
    await resumed.session.open();
    expect(snapshotMode).toBe('hardcore');
    expect(savedMode).toBe('normal');
    resumed.session.start({ resume: true });
    expect(resumed.game.start).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'normal', livesMode: 'hardcore', resume: true }),
    );
  });
});
