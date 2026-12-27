import { LADDER_KEY, bindActionKeys, CanvasGame } from '@halo/game-utils';
import { actionForKey } from './controller';
import type { Rng, Size } from '@halo/game-sdk';
import { SoundEffects } from './audio';
import { Controller, type ActionSink } from './controller';
import { bindGestures } from './game-input';
import { atLevel, createGame, hardDrop, move, rotate, tick, upcoming } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import type { GameState, LockResult, Step } from './logic/types';
import { Renderer } from './view/renderer';
import { Stage } from './view/stage';

/** Ankfall: steer falling number pairs, merge equal numbers into sums, cash out at the target. */
export class AnkfallGame extends CanvasGame {
  private renderer!: Renderer;
  private readonly stage = new Stage();
  private sound!: SoundEffects;
  private controller!: Controller;
  private rng!: Rng;
  private state!: GameState;
  private resolving = false;
  private cleanups: (() => void)[] = [];

  protected override async onMount(): Promise<void> {
    this.sound = new SoundEffects(this.ctx.audio, this.ctx.haptics);
    this.controller = new Controller(this.createSink());
    this.renderer = new Renderer(this.g);
    this.onResize(this.ctx.size());
    this.cleanups.push(
      bindGestures(this.ctx, this.controller, () => this.renderer.layout.cell),
      bindActionKeys(this.ctx.input, actionForKey, this.controller),
    );
    this.rng = this.ctx.rng('init');
    this.state = createGame('classic', 'init', this.rng);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected override onDestroy(): void {
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups = [];
    this.sound.dispose();
  }

  protected override onResize(size: Size): void {
    this.renderer?.resize(size.width, size.height, this.ctx.safeArea());
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.rng = this.ctx.rng(seed);
    if (!resume) this.state = atLevel(createGame(mode, seed, this.rng), this.firstLevel());
    this.reachLevel(this.state.level);
    this.resolving = false;
    this.stage.sync(this.state.board);
    this.ctx.report.score(this.state.score);
    this.controller.enabled = true;
  }

  override pause(): void {
    this.controller.releaseAll();
    this.controller.enabled = false;
    super.pause();
  }

  override resume(): void {
    this.controller.enabled = true;
    super.resume();
  }

  protected draw(): void {
    const next = upcoming(this.state, this.rng);
    this.renderer.render(this.state, this.stage, next, !this.resolving);
  }

  protected save(): unknown {
    return this.state && this.state.status === 'playing' ? serializeRun(this.state) : null;
  }

  /** The saved blob carries its seed, so the remaining pieces come out exactly as before. */
  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }

  private createSink(): ActionSink {
    return {
      moveHorizontal: (direction) =>
        this.act(
          () => move(this.state, direction),
          () => this.sound.move(),
        ),
      rotate: () =>
        this.act(
          () => rotate(this.state),
          () => this.sound.rotate(),
        ),
      drop: () => {
        if (this.resolving) return;
        const out = hardDrop(this.state, this.rng);
        if (out) this.afterLock(out.result);
      },
    };
  }

  /** Apply a pure state change; run `feedback` only when it actually changed something. */
  private act(change: () => GameState, feedback: () => void): void {
    if (this.resolving) return;
    const next = change();
    if (next === this.state) return;
    this.state = next;
    feedback();
  }

  protected update(dtMs: number): void {
    this.reachLevel(this.state.level);
    this.stage.update(dtMs);
    if (this.resolving || this.state.status !== 'playing') return;
    this.controller.update(dtMs);
    const out = tick(this.state, dtMs, this.controller.softDrop, this.rng);
    this.state = out.state;
    if (out.result) this.afterLock(out.result);
  }

  /** The logic has already moved on; the view replays what happened, then input unlocks. */
  private afterLock(result: LockResult): void {
    this.state = result.state;
    this.ctx.report.score(this.state.score);
    if (result.steps.length === 0) {
      this.sound.lock();
      return this.settle();
    }
    this.resolving = true;
    this.stage.playSteps(
      result.steps,
      (step) => this.stepFeedback(step),
      () => this.settle(result),
    );
  }

  private stepFeedback(step: Step): void {
    if (step.kind === 'merge') this.sound.merge(step.chain);
    else if (step.kind === 'cash') this.sound.cash();
    else if (step.kind === 'op') this.sound.operator();
    else if (step.kind === 'place') this.sound.lock();
  }

  private settle(result?: LockResult): void {
    this.resolving = false;
    if (result?.levelUp) this.sound.levelUp();
    if (this.state.status === 'over') this.endRun();
  }

  /** Stop input, then hand the result to the host. */
  private endRun(): void {
    if (this.finished) return;
    this.controller.releaseAll();
    this.controller.enabled = false;
    this.sound.gameOver();
    this.elapsedMs = this.state.elapsedMs;
    this.finish(this.state.score, {
      level: this.state.level,
      bestChain: this.state.bestChain,
      highest: this.state.highest,
      cashed: this.state.cashed,
    });
  }
}
