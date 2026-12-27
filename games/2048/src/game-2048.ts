import type { Game, GameContext, Rng, StartOptions } from '@halo/game-sdk';
import { createGameLoop, type GameLoop } from '@halo/game-utils';
import { CONFIG, MODE_NAMES } from './config';
import { SoundEffects } from './audio';
import { registerInputs } from './input';
import {
  applyMove,
  continuePlaying,
  createGame,
  finish,
  highestTile,
  undoMove,
} from './logic/game';
import type { Direction, GameState } from './logic/types';
import type { BoardView } from './view/board-view';
import type { Hud } from './view/hud';
import { frameFrom } from './view/frame';
import { buildShell } from './view/shell';
import { restoreRun, serializeRun, type SavedRun } from './persistence';

const DEFAULT_MODE = 'classic';

/** The 2048 game: owns the DOM, wires input to pure logic, reports the final score. */
export class Game2048 implements Game {
  private ctx!: GameContext;
  private shell: HTMLElement | null = null;
  private board!: BoardView;
  private hud!: Hud;
  private sound!: SoundEffects;
  private loop: GameLoop | null = null;
  private state!: GameState;
  private rng!: Rng;
  private mode = DEFAULT_MODE;
  private seed = '';
  private best = 0;
  private elapsedMs = 0;
  private timeLeftMs: number = CONFIG.timedDurationMs;
  private reported = false;
  private restored = false;
  private offInput: (() => void) | null = null;

  async mount(context: GameContext): Promise<void> {
    this.ctx = context;
    this.sound = new SoundEffects(context.audio, context.haptics);
    this.mountDom();
    this.offInput = registerInputs(context, {
      onMove: (direction) => this.handleMove(direction),
      onUndo: () => this.handleUndo(),
    });
  }

  start(options: StartOptions): void {
    this.mode = options.mode;
    this.hud.setMode(this.modeName());
    if (options.resume && this.restored) this.resumeRun(options.seed);
    else this.begin(options.seed);
    this.startLoop();
    void this.loadBest();
  }

  pause(): void {
    this.loop?.pause();
  }

  resume(): void {
    this.loop?.resume();
  }

  restart(options: { seed: string }): void {
    this.begin(options.seed);
    this.loop?.stop();
    this.startLoop();
  }

  serialize(): unknown {
    if (!this.state || this.state.status === 'over') return null;
    return serializeRun(this.state, this.elapsedMs, this.timeLeftMs);
  }

  restore(saved: unknown): void {
    const run = restoreRun(saved as SavedRun);
    if (!run) return;
    this.state = run.state;
    this.elapsedMs = run.elapsedMs;
    this.timeLeftMs = run.timeLeftMs;
    this.restored = true;
    this.board.reset(this.state.tiles);
    this.renderHud();
  }

  destroy(): void {
    this.loop?.stop();
    this.loop = null;
    this.offInput?.();
    this.offInput = null;
    this.sound?.dispose();
    this.board?.dispose();
    this.shell?.remove();
    this.shell = null;
  }

  private mountDom(): void {
    const parts = buildShell(this.ctx, this.modeName(), {
      onUndo: () => this.handleUndo(),
      onRestart: () => this.restart({ seed: this.seed }),
      onContinue: () => this.keepGoing(),
      onFinish: () => this.bankRun(),
    });
    this.shell = parts.shell;
    this.board = parts.board;
    this.hud = parts.hud;
  }

  private async loadBest(): Promise<void> {
    this.best = (await this.ctx.scores.best(this.mode)) ?? 0;
    this.renderHud();
  }

  private modeName(): string {
    return MODE_NAMES[this.mode] ?? MODE_NAMES['classic'] ?? '';
  }

  private begin(seed: string): void {
    this.seed = seed;
    this.rng = this.ctx.rng(seed);
    this.state = createGame(this.mode, this.rng);
    this.elapsedMs = 0;
    this.timeLeftMs = CONFIG.timedDurationMs;
    this.reported = false;
    this.board.reset(this.state.tiles);
    this.renderHud();
  }

  private resumeRun(seed: string): void {
    this.seed = seed;
    this.rng = this.ctx.rng(seed);
    this.restored = false;
    this.reported = false;
  }

  private startLoop(): void {
    this.loop = createGameLoop({ update: (dtMs) => this.tick(dtMs) });
    this.loop.start();
  }

  private tick(dtMs: number): void {
    if (this.state.status === 'over') return;
    this.elapsedMs += dtMs;
    if (this.mode !== 'timed') return;
    this.timeLeftMs = Math.max(0, this.timeLeftMs - dtMs);
    this.renderHud();
    if (this.timeLeftMs === 0) this.bankRun();
  }

  private handleMove(direction: Direction): void {
    if (this.state.status !== 'playing') return;
    const outcome = applyMove(this.state, direction, this.rng);
    if (!outcome.moved) return this.sound.blocked();
    const before = highestTile(this.state.tiles);
    this.state = outcome.state;
    this.board.animate(frameFrom(outcome));
    this.sound.move(outcome.merged.map((m) => m.value));
    this.ctx.report.score(this.state.score);
    this.afterMove(before);
  }

  private afterMove(highestBefore: number): void {
    this.best = Math.max(this.best, this.state.score);
    this.renderHud();
    if (highestTile(this.state.tiles) > highestBefore && highestBefore >= CONFIG.recordHapticMin) {
      this.sound.newRecord();
    }
    if (this.state.status === 'won') this.sound.win();
    if (this.state.status === 'over') this.bankRun();
  }

  private handleUndo(): void {
    const previous = undoMove(this.state);
    if (!previous) return;
    this.state = previous;
    this.board.reset(this.state.tiles);
    this.sound.undo();
    this.ctx.report.score(this.state.score);
    this.renderHud();
  }

  private keepGoing(): void {
    this.state = continuePlaying(this.state);
    this.renderHud();
    if (this.state.status === 'over') this.bankRun();
  }

  /** End the run and hand the result to the host exactly once. */
  private bankRun(): void {
    if (this.reported) return;
    this.reported = true;
    this.state = finish(this.state);
    this.loop?.stop();
    this.renderHud();
    this.sound.gameOver();
    this.ctx.report.gameOver({
      score: this.state.score,
      durationMs: Math.round(this.elapsedMs),
      mode: this.mode,
      seed: this.seed,
      meta: { highestTile: highestTile(this.state.tiles), moves: this.state.moves },
    });
  }

  private renderHud(): void {
    const total = CONFIG.undosPerMode[this.mode] ?? 0;
    this.hud.render({
      score: this.state.score,
      best: this.best,
      undosLeft: total === 0 ? null : this.state.undosLeft,
      canUndo:
        this.state.previous !== null && this.state.undosLeft > 0 && this.state.status === 'playing',
      timeLeftMs: this.mode === 'timed' ? this.timeLeftMs : null,
      won: this.state.status === 'won',
    });
    this.hud.setLowTime(this.mode === 'timed' && this.timeLeftMs <= CONFIG.lowTimeMs);
  }
}
