import { LADDER_KEY, bindActionKeys, inside, CanvasGame } from '@halo/game-utils';
import { actionForKey } from './controller';
import type { Size } from '@halo/game-sdk';
import { SoundEffects } from './audio';
import { Controller, type ActionSink } from './controller';
import { Effects } from './effects';
import { bindTouch, type Point } from './touch';
import { GameState, type StepResult, type WordDropSaved } from './logic/state';
import { columnAt } from './view/layout';
import { ParticleSystem } from './view/particles';
import { GameRenderer } from './view/renderer';

const MS_PER_SECOND = 1000;
const TIPS_MS = 6000;

/** Word Drop: letters fall one at a time; spell words in rows and columns to clear them. */
export class WordDropGame extends CanvasGame {
  private renderer!: GameRenderer;
  private state!: GameState;
  private readonly particles = new ParticleSystem();
  private readonly fx = new Effects(
    this.particles,
    () => this.renderer,
    () => this.sound,
  );
  private sound!: SoundEffects;
  private controller!: Controller;
  private actions!: ActionSink;
  private clockMs = 0;
  private cleanups: (() => void)[] = [];

  protected override async onMount(): Promise<void> {
    this.sound = new SoundEffects(this.ctx.audio, this.ctx.haptics);
    this.actions = this.createSink();
    this.controller = new Controller(this.actions);
    this.renderer = new GameRenderer(this.g);
    this.onResize(this.ctx.size());
    this.cleanups.push(
      bindTouch(this.ctx, (e) => this.local(e), this.touchActions()),
      bindActionKeys(this.ctx.input, actionForKey, this.controller),
    );
    this.state = this.newState('init');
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

  protected begin(_mode: string, seed: string, resume: boolean): void {
    if (!resume) {
      this.state = this.newState(seed);
      this.state.startLevel = this.firstLevel();
      this.state.updateSpeed();
    }
    this.clockMs = 0;
    this.fx.reset();
    this.controller.enabled = true;
    this.ctx.report.score(this.state.score);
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
    this.renderer.render(this.state, this.particles, {
      hint: this.fx.hint,
      flashes: this.fx.flashes,
      clockMs: this.clockMs,
      tips: this.state.wordsCleared === 0 && this.elapsedMs < TIPS_MS,
    });
  }

  protected save(): unknown {
    return this.state && !this.state.gameOver ? this.state.serialize() : null;
  }

  protected load(data: unknown): { mode: string; seed: string } | null {
    const saved = data as Partial<WordDropSaved> | null;
    if (!saved?.grid || !saved.mode) return null;
    this.mode = saved.mode;
    this.state = this.newState('resume');
    this.state.restore(saved);
    return { mode: this.mode, seed: '' };
  }

  private newState(seed: string): GameState {
    const rng = this.ctx.rng(seed);
    return new GameState(this.mode || 'marathon', () => rng.next());
  }

  private createSink(): ActionSink {
    return {
      moveHorizontal: (direction) => {
        if (this.state.move(direction)) this.sound.move();
      },
      softDrop: () => {
        if (this.state.softDrop()) this.ctx.report.score(this.state.score);
      },
      hardDrop: () => this.handleStep(this.state.hardDrop()),
      hold: () => {
        if (this.state.swapHold()) this.sound.hold();
      },
      hint: () => this.showHint(),
    };
  }

  private touchActions() {
    return {
      press: (at: Point) => this.pressedAt(at),
      move: (at: Point) => this.aim(at.x),
      softStep: () => this.actions.softDrop(),
      flick: () => this.actions.hardDrop(),
      cellSize: () => this.renderer.cellSize,
    };
  }

  /** Hold box swaps the letter, Hint button shows the best column, anywhere else aims the letter. */
  private pressedAt(at: Point): void {
    const { hold, hintButton } = this.renderer.layout;
    if (!this.controller.enabled) return;
    if (inside(hold, { x: at.x, y: at.y })) this.actions.hold();
    else if (inside(hintButton, { x: at.x, y: at.y })) this.showHint();
    else this.aim(at.x);
  }

  private aim(x: number): void {
    if (!this.controller.enabled) return;
    if (this.state.moveTo(columnAt(this.renderer.layout, x))) this.sound.move();
  }

  private showHint(): void {
    const found = this.state.useHint();
    if (!found) return;
    this.fx.showHint(found);
    this.sound.hold();
  }

  protected update(dtMs: number): void {
    this.reachLevel(this.state.level);
    this.particles.update(dtMs / MS_PER_SECOND);
    this.clockMs += dtMs;
    this.fx.fade(dtMs);
    if (this.state.gameOver) return;
    this.controller.update(dtMs);
    this.handleStep(this.state.tick(dtMs));
  }

  private handleStep(result: StepResult): void {
    if (result.locked) {
      this.fx.hint = null;
      this.sound.drop();
      this.ctx.report.score(this.state.score);
    }
    result.wordsCleared.forEach((match) => this.fx.word(match));
    if (result.cascadeCount > 1) this.fx.combo(result.cascadeCount);
    if (result.wordsCleared.length > 0) this.ctx.report.score(this.state.score);
    if (result.gameOver) this.endRun();
  }

  private endRun(): void {
    if (this.finished) return;
    this.controller.releaseAll();
    this.controller.enabled = false;
    this.sound.gameOver();
    this.finish(this.state.score, {
      words: this.state.wordsCleared,
      bestWord: this.state.bestWord,
    });
  }
}
