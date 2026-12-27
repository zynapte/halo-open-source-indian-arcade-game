import { LADDER_KEY, bindActionKeys, inside, CanvasGame } from '@halo/game-utils';
import { actionForKey } from './controller';
import type { GameContext, Size } from '@halo/game-sdk';
import { SoundEffects } from './audio';
import { Controller, type Action, type ActionSink } from './controller';
import { showLock } from './effects';
import { bindGestures } from './game-input';
import { GameState, type LockResult } from './logic/state';
import { ParticleSystem } from './view/particles';
import { GameRenderer, HINT_PIECES } from './view/renderer';

const MS_PER_SECOND = 1000;

/** Eentfall: wires input to the pure GameState, paints it, and reports the final score once. */
export class EentfallGame extends CanvasGame {
  private renderer!: GameRenderer;
  private particles = new ParticleSystem();
  private sound!: SoundEffects;
  private controller!: Controller;
  private state!: GameState;
  private seenHint = false;
  private cleanups: (() => void)[] = [];

  override async mount(context: GameContext): Promise<void> {
    await super.mount(context);
    this.seenHint = (await context.storage.get<boolean>('seenHint')) ?? false;
    this.renderer.showHint = !this.seenHint;
  }

  protected override async onMount(): Promise<void> {
    this.sound = new SoundEffects(this.ctx.audio, this.ctx.haptics);
    this.controller = new Controller(this.createSink());
    this.renderer = new GameRenderer(this.g);
    this.onResize(this.ctx.size());
    this.cleanups.push(
      bindActionKeys(this.ctx.input, actionForKey, this.controller),
      bindGestures(this.ctx, this.controller, {
        cellSize: () => this.renderer.layout.cell,
        softStep: () => this.softStep(),
        tapAction: (x, y) => this.tapAction(x, y),
      }),
    );
    this.state = new GameState('marathon', this.ctx.rng('init'));
    await this.openLadder(LADDER_KEY, 'marathon');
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
    if (!resume) {
      this.state = new GameState(mode, this.ctx.rng(seed));
      if (mode === 'marathon') this.state.startLevel = this.state.level = this.firstLevel();
      this.particles = new ParticleSystem();
    }
    this.reachLevel(this.state.level);
    this.ctx.report.score(this.state.score);
    this.controller.releaseAll();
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
    this.renderer.render(this.state, this.particles);
  }

  protected save(): unknown {
    if (!this.state || this.state.gameOver) return null;
    return { seed: this.seed, mode: this.mode, state: this.state.serialize() };
  }

  /** Rebuild from the saved seed so the piece sequence continues exactly where it stopped. */
  protected load(saved: unknown): { mode: string; seed: string } | null {
    const blob = saved as {
      seed?: string;
      mode?: string;
      state?: Parameters<GameState['restore']>[0];
    } | null;
    if (!blob?.seed || !blob.mode) return null;
    const state = new GameState(blob.mode, this.ctx.rng(blob.seed));
    if (!state.restore(blob.state)) return null;
    this.state = state;
    return { mode: blob.mode, seed: blob.seed };
  }

  private markHintSeen(): void {
    if (this.seenHint) return;
    this.seenHint = true;
    this.renderer.showHint = false;
    void this.ctx.storage.set('seenHint', true);
  }

  protected update(dtMs: number): void {
    this.reachLevel(this.state.level);
    this.particles.update(dtMs / MS_PER_SECOND);
    this.controller.update(dtMs);
    const locked = this.state.update(dtMs, this.controller.softDrop);
    this.afterAction(locked);
  }

  private afterAction(locked: LockResult | null): void {
    if (locked) {
      showLock(locked, { renderer: this.renderer, particles: this.particles, sound: this.sound });
      this.ctx.report.score(this.state.score);
      if (this.state.pieces >= HINT_PIECES) this.markHintSeen();
    }
    if (this.state.gameOver) this.endRun();
  }

  /** Where a tap landed decides the action: the Hold box holds, the left half rotates back, the rest rotates. */
  private tapAction(clientX: number, clientY: number): Action {
    const { x, y } = this.local({ x: clientX, y: clientY });
    const { hold, width } = this.renderer.layout;
    if (inside(hold, { x, y })) return 'hold';
    return x < width / 2 ? 'rotateCCW' : 'rotateCW';
  }

  private softStep(): void {
    if (this.controller.enabled && this.state.softDropStep())
      this.ctx.report.score(this.state.score);
  }

  private createSink(): ActionSink {
    return {
      moveHorizontal: (direction) => {
        if (this.state.move(direction)) this.sound.move();
      },
      rotate: (direction) => {
        if (this.state.rotate(direction)) this.sound.rotate();
      },
      hold: () => {
        if (this.state.swapHold()) this.sound.hold();
      },
      drop: () => {
        const { rows, result } = this.state.hardDrop();
        if (rows > 0) this.sound.drop();
        this.afterAction(result);
      },
    };
  }

  /** Stop input, then hand the result to the host. */
  private endRun(): void {
    if (this.finished) return;
    this.markHintSeen();
    this.controller.releaseAll();
    this.controller.enabled = false;
    this.sound.gameOver(this.state.won);
    this.elapsedMs = this.state.elapsedMs;
    this.finish(this.state.finalScore(), {
      lines: this.state.lines,
      level: this.state.level,
      pieces: this.state.pieces,
      won: this.state.won,
    });
  }
}
