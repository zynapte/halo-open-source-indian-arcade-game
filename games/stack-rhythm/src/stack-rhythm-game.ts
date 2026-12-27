import type { Size } from '@halo/game-sdk';
import { CanvasGame } from '@halo/game-utils';
import { SoundEffects } from './audio';
import { GameState, type StackRhythmSaved } from './logic/state';
import { ParticleSystem } from './view/particles';
import { GameRenderer } from './view/renderer';

const MS_PER_SECOND = 1000;
const TEXT_LIFT = 60;
const BEATS_PER_CYCLE = 2;

/** Stack Rhythm: drop the sliding block on the beat; whatever overhangs is sliced away. */
export class StackRhythmGame extends CanvasGame {
  private renderer!: GameRenderer;
  private state!: GameState;
  private readonly particles = new ParticleSystem();
  private sound!: SoundEffects;
  private lastBeat = 0;

  protected override onMount(): void {
    this.sound = new SoundEffects(this.ctx.audio, this.ctx.haptics);
    this.renderer = new GameRenderer(this.g);
    this.onResize(this.ctx.size());
    this.state = this.newState('init');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected override onResize(size: Size): void {
    this.renderer?.resize(size.width, size.height, this.ctx.safeArea());
  }

  protected begin(_mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = this.newState(seed);
    this.lastBeat = 0;
    this.particles.clear();
    this.ctx.report.score(this.state.score);
  }

  protected override onTap(): void {
    this.drop();
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (pressed && (key === ' ' || key === 'Enter')) this.drop();
  }

  protected draw(): void {
    this.renderer.render(this.state, this.particles);
  }

  protected save(): unknown {
    return this.state && !this.state.gameOver ? this.state.serialize() : null;
  }

  protected load(data: unknown): { mode: string; seed: string } | null {
    if (!data || typeof data !== 'object') return null;
    const saved = data as Partial<StackRhythmSaved>;
    if (!saved.stack?.length) return null;
    this.mode = saved.mode ?? 'endless';
    this.state = this.newState('resume');
    this.state.restore(saved);
    return { mode: this.mode, seed: '' };
  }

  private newState(seed: string): GameState {
    const rng = this.ctx.rng(seed);
    return new GameState(this.mode || 'endless', () => rng.next());
  }

  protected override afterFinish(dtMs: number): void {
    this.particles.update(dtMs / MS_PER_SECOND);
  }

  protected update(dtMs: number): void {
    const dt = dtMs / MS_PER_SECOND;
    this.particles.update(dt);
    if (this.state.gameOver) return;
    this.state.update(dt);
    this.tickBeat();
  }

  /** One tick for every half cycle of the slide, i.e. each time the block crosses the centre. */
  private tickBeat(): void {
    const beat = Math.floor(this.state.slideProgress * BEATS_PER_CYCLE);
    if (beat === this.lastBeat) return;
    this.lastBeat = beat;
    this.sound.beat();
  }

  private drop(): void {
    if (this.state.gameOver) return;
    const result = this.state.drop();
    if (result.missed) return this.endRun();
    const { x, y } = this.renderer.center;
    if (result.perfect) {
      this.sound.perfect(this.state.combo);
      this.particles.addText(x, y - TEXT_LIFT, `PERFECT x${this.state.combo}`, '#00E5A8');
    } else {
      this.sound.slice();
      if (result.debris)
        this.particles.addDebris(result.debris, result.debrisDirection, result.debrisAxis);
    }
    this.ctx.report.score(this.state.score);
  }

  private endRun(): void {
    if (this.finished) return;
    this.sound.miss();
    this.ctx.report.score(this.state.score);
    this.finish(this.state.score, {
      height: this.state.stack.length - 1,
      bestCombo: this.state.bestCombo,
    });
  }
}
