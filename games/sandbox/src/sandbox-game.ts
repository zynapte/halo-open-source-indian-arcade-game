import type { Game, GameContext, StartOptions } from '@halo/game-sdk';
import { createGameLoop, type GameLoop } from '@halo/game-utils';
import { CONFIG } from './config';
import { initSandboxState, isGameOver, updateSandboxState, type SandboxState } from './logic/state';
import { CanvasHost } from './view/canvas-host';
import { renderSandbox } from './view/canvas';

/** The Sandbox test game: exercises every service the shell offers. */
export class SandboxGame implements Game {
  private ctx!: GameContext;
  private host: CanvasHost | null = null;
  private loop: GameLoop | null = null;
  private state!: SandboxState;
  private mode = 'normal';
  private seed = '';
  private unsubscribers: (() => void)[] = [];

  async mount(context: GameContext): Promise<void> {
    this.ctx = context;
    this.host = new CanvasHost(context);
    const seenHint = (await context.storage.get<boolean>('seenHint')) ?? false;
    this.state = this.freshState('init', seenHint);
    this.unsubscribers.push(
      context.input.on('tap', () => this.handleTap()),
      context.input.on('swipe', () => this.handleSwipe()),
    );
  }

  start(options: StartOptions): void {
    this.mode = options.mode;
    this.seed = options.seed;
    if (!options.resume) this.state = this.freshState(this.seed, this.state.seenHint);
    this.loop = createGameLoop({
      update: (dtMs) => this.update(dtMs),
      render: () => this.render(),
    });
    this.loop.start();
  }

  pause(): void {
    this.loop?.pause();
  }

  resume(): void {
    this.loop?.resume();
  }

  restart(options: { seed: string }): void {
    this.seed = options.seed;
    this.state = this.freshState(this.seed, this.state.seenHint);
    this.loop?.stop();
    this.loop?.start();
  }

  serialize(): unknown {
    return this.state;
  }

  restore(saved: unknown): void {
    if (saved && typeof saved === 'object') this.state = saved as SandboxState;
  }

  destroy(): void {
    this.loop?.stop();
    this.loop = null;
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
    this.unsubscribers = [];
    this.host?.dispose();
    this.host = null;
  }

  private freshState(seed: string, seenHint: boolean): SandboxState {
    const { width, height } = this.ctx.size();
    return initSandboxState(width, height, this.ctx.rng(seed), seenHint);
  }

  private handleTap(): void {
    const { ctx, state } = this;
    state.score += 1;
    state.seenHint = true;
    void ctx.storage.set('seenHint', true);
    ctx.haptics.play('tap');
    ctx.audio.playTone(440 + state.score * 10, 80);
    ctx.report.score(state.score);
    if (isGameOver(state)) this.finish();
  }

  private handleSwipe(): void {
    this.state.ball.colorIndex = (this.state.ball.colorIndex + 1) % CONFIG.colors.length;
    this.ctx.haptics.play('selection');
  }

  private update(dtMs: number): void {
    if (this.mode === 'crash' && this.state.elapsedMs >= CONFIG.crashTimeoutMs) {
      throw new Error('Sandbox forced crash test error!');
    }
    const { width, height } = this.ctx.size();
    this.state = updateSandboxState(this.state, dtMs, width, height);
    if (isGameOver(this.state)) this.finish();
  }

  private render(): void {
    if (!this.host) return;
    const { width, height } = this.ctx.size();
    renderSandbox(this.host.context, this.state, width, height);
  }

  private finish(): void {
    this.loop?.stop();
    this.ctx.report.gameOver({
      score: this.state.score,
      durationMs: this.state.elapsedMs,
      mode: this.mode,
      seed: this.seed,
    });
  }
}
