import {
  usesLivesMode,
  type GameContext,
  type GameResult,
  type LivesMode,
  type SavedRun,
  type StartOptions,
} from '@halo/game-sdk';
import { createGameContext } from './context';
import { SessionCore } from './session-core';
import { makeSnapshot, releaseServices, runSnapshot, watchUncaughtErrors } from './session-helpers';
import { ReviveKeeper } from './revive-keeper';
import { RunRecorder } from './run-recorder';
import { packSavedMode, pickRun, seedForMode, unpackSavedMode } from './run-seed';
import type { GameSessionDeps, SessionServices, SessionSnapshot } from './types';
import { Viewport } from './viewport';

/** Runs one game from open to exit, owning its lifecycle, saving and score submission. */
export class GameSession extends SessionCore {
  private score = 0;
  private lastResult: GameResult | null = null;
  private personalBest = false;
  private savedRun: SavedRun | null = null;
  private seed = '';
  private runMode = '';
  private runLives: LivesMode = 'standard';
  /** What the player has picked for the next run; a run in progress keeps the mode it started with. */
  private pickedLives: LivesMode;
  private submittedRuns = new WeakSet<GameResult>();
  private readonly keeper = new ReviveKeeper();
  private readonly source = {
    game: () => this.game,
    score: () => this.score,
    active: () => this.current === 'playing',
  };
  private readonly viewport: Viewport;
  private readonly recorder: RunRecorder;
  protected readonly services: SessionServices;
  private removeErrorListener: (() => void) | null = null;

  constructor(private readonly deps: GameSessionDeps) {
    super();
    this.services = deps.services;
    this.pickedLives = deps.livesMode ?? 'standard';
    this.viewport = new Viewport(deps.root);
    this.recorder = new RunRecorder(
      deps.services.records,
      deps.services.logger,
      deps.entry.manifest.scoring.direction,
    );
  }

  /** Load the game module, build its context and mount it. */
  async open(): Promise<void> {
    if (this.current !== 'idle') return;
    this.transition('loading');
    try {
      const module = await this.deps.entry.load();
      this.game = module.createGame();
      this.savedRun = await this.services.records.loadState();
      await this.game.mount(this.buildContext());
      this.removeErrorListener = watchUncaughtErrors((error) => this.fail(error));
      this.transition('ready');
    } catch (error) {
      this.fail(error);
    }
  }

  start(options: { resume: boolean }): void {
    if (!this.game || (this.current !== 'ready' && this.current !== 'gameover')) return;
    this.guard(() => {
      const saved = options.resume ? this.savedRun : null;
      const run = pickRun(this.deps.entry.manifest.id, this.deps.mode, saved, this.deps.fixedSeed);
      // A saved run keeps the lives mode it started with, so the picker cannot be used to switch mid-run.
      const unpacked = unpackSavedMode(run.mode);
      this.runMode = unpacked.mode;
      this.runLives = saved ? unpacked.livesMode : this.nextLives();
      this.seed = run.seed;
      if (saved) this.game?.restore?.(JSON.parse(saved.stateJson));
      this.score = 0;
      this.savedRun = null;
      // Before `start`: a resumed game reports its score from inside it, and only a playing run listens.
      this.transition('playing');
      this.game?.start(this.startOptions(saved !== null));
      this.keeper.watch(this.source, undefined, unpacked.revives);
    });
  }

  /** Continue a run that just ended, from a few seconds before the end (the caller charges a life for it). */
  revive(): void {
    const point = this.keeper.pick(this.runLives);
    if (!this.game || this.current !== 'gameover' || !point) return;
    this.guard(() => {
      this.game?.restore?.(JSON.parse(point.stateJson));
      this.game?.start(this.startOptions(true));
      this.score = point.score;
      [this.lastResult, this.personalBest] = [null, false];
      this.playing();
      this.keeper.watch(this.source, point, this.keeper.used + 1);
    });
  }

  /** `livesMode` is only passed to games that declare lives, so other games see the options they always did. */
  private withLives<T extends object>(base: T): T & { livesMode?: LivesMode } {
    return this.deps.entry.manifest.lives ? { ...base, livesMode: this.runLives } : base;
  }

  private startOptions(resume: boolean): StartOptions {
    const level = resume ? undefined : this.deps.level;
    return this.withLives({ mode: this.runMode, seed: this.seed, resume, ...(level && { level }) });
  }

  /** The mode a new run uses: what the player picked, but Standard where lives do not matter. */
  private nextLives(): LivesMode {
    return usesLivesMode(this.deps.entry.manifest, this.runMode) ? this.pickedLives : 'standard';
  }

  /** The lives mode the next new run will use. Never changes a run that is already going. */
  setLivesMode(mode: LivesMode): void {
    this.pickedLives = mode;
  }

  /** Input and sound on, and the run is going. */
  private playing(): void {
    this.services.input.setEnabled(true);
    this.services.audio.resumeContext?.();
    this.transition('playing');
  }

  pause(): void {
    if (this.current !== 'playing') return;
    this.guard(() => {
      this.game?.pause();
      this.services.input.setEnabled(false);
      this.services.audio.suspend?.();
      this.persistProgress();
      this.transition('paused');
    });
  }

  resume(): void {
    if (this.current !== 'paused') return;
    this.guard(() => {
      this.game?.resume();
      this.playing();
    });
  }

  restart(): void {
    if (!this.game || !['playing', 'paused', 'gameover'].includes(this.current)) return;
    this.guard(() => {
      this.seed = this.deps.fixedSeed ?? seedForMode(this.deps.entry.manifest.id, this.deps.mode);
      this.score = 0;
      [this.lastResult, this.personalBest] = [null, false];
      this.runLives = this.nextLives();
      this.game?.restart(this.withLives({ seed: this.seed }));
      this.playing();
      this.keeper.watch(this.source);
    });
  }

  /** Save progress, free everything the game holds and stop notifying. */
  async exit(): Promise<void> {
    if (this.current === 'playing' || this.current === 'paused') this.persistProgress();
    this.keeper.end();
    this.removeErrorListener?.();
    this.removeErrorListener = null;
    this.destroyGame();
    this.viewport.dispose();
    releaseServices(this.services);
    this.current = 'idle';
    this.feed.notify();
    this.feed.clear();
  }

  private buildContext(): GameContext {
    this.viewport.observe();
    return createGameContext({
      root: this.deps.root,
      manifest: this.deps.entry.manifest,
      services: this.services,
      viewport: this.viewport,
      report: {
        score: (value) => this.reportScore(value),
        gameOver: (result) => this.reportGameOver(result),
      },
    });
  }

  private reportScore(value: number): void {
    if (this.current !== 'playing') return;
    this.score = value;
    this.feed.notify();
  }

  private reportGameOver(result: GameResult): void {
    if (this.current !== 'playing' || this.submittedRuns.has(result)) return;
    this.submittedRuns.add(result);
    this.lastResult = result;
    this.score = result.score;
    this.transition('gameover');
    void this.recorder.recordFinished(result, this.runLives).then((best) => {
      this.personalBest = best;
      this.feed.notify();
    });
  }

  /** Save an in-progress run if the game can serialize one. */
  private persistProgress(): void {
    const run = runSnapshot(this.game, {
      mode: packSavedMode(this.runMode, this.runLives, this.keeper.used),
      seed: this.seed,
    });
    if (run) this.recorder.saveProgress(run);
  }

  protected snapshot(): SessionSnapshot {
    return makeSnapshot(
      {
        state: this.current,
        score: this.score,
        lastResult: this.lastResult,
        personalBest: this.personalBest,
        errorMessage: this.errorMessage,
        livesMode: this.savedRun ? unpackSavedMode(this.savedRun.mode).livesMode : this.runLives,
      },
      this.savedRun,
      this.keeper.allows(this.runLives),
    );
  }
}
