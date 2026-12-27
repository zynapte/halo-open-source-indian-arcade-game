import { LADDER_KEY, CanvasGame, SoundKit, type Point, type View } from '@halo/game-utils';
import { CONFIG, shooterHome } from './config';
import { advance, createGame, nextLevel, shoot, type GameState } from './logic/game';
import { launchVelocity, type Marble } from './logic/physics';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawAim, drawHud, scaleFor, toWorld, type Scale } from './view/draw';
import { drawGround } from './view/ground';
import { Stage } from './view/stage';

const CLEAR_WAIT_MS = 1400;
const OVER_WAIT_MS = 900;

/** Kancha: pull back and flick the shooter marble to knock target marbles out of the ring. */
export class KanchaGame extends CanvasGame {
  private state!: GameState;
  private sound!: SoundKit;
  private scale: Scale = { k: 3, x: 0, y: 0 };
  private pull: { x: number; y: number } | null = null;
  private stage = new Stage();
  private waitMs = 0;

  protected override async onMount(): Promise<void> {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    scaleFor(this.view); // sizes the arena and places the ring before any targets are laid out
    if (!resume) this.state = createGame(mode, seed, this.ctx.rng(seed), this.firstLevel());
    this.reachLevel(this.state.level);
    this.pull = null;
    this.stage = new Stage();
    this.waitMs = 0;
    this.ctx.report.score(this.state.score);
  }

  private pullFor(at: Point): { x: number; y: number } {
    const w = toWorld(this.scale, at.x, at.y);
    const from = shooterHome();
    const dx = w.x - from.x;
    const dy = w.y - from.y;
    const len = Math.hypot(dx, dy);
    const k = len > CONFIG.maxPull ? CONFIG.maxPull / len : 1;
    return { x: dx * k, y: dy * k };
  }

  protected override onDragStart(at: Point): void {
    if (this.state.phase === 'aim') this.pull = this.pullFor(at);
  }

  protected override onDragMove(at: Point): void {
    if (this.pull && this.state.phase === 'aim') this.pull = this.pullFor(at);
  }

  protected override onDragEnd(at: Point): void {
    if (!this.pull) return;
    const pull = this.pullFor(at);
    this.pull = null;
    const next = shoot(this.state, pull);
    if (next === this.state) return;
    this.state = next;
    this.sound.tone({ hz: 220, ms: 70, type: 'square', volume: 0.15 });
    this.sound.haptic('tap');
    this.stage.fx.jolt(0.25);
  }

  protected update(dtMs: number): void {
    this.stage.update(dtMs, this.state.marbles);
    if (this.state.phase === 'rolling') return this.roll(dtMs);
    if (this.state.phase === 'cleared') return this.afterClear(dtMs);
    if (this.state.phase === 'over') this.afterOver(dtMs);
  }

  private roll(dtMs: number): void {
    const before = this.state.score;
    const out = advance(this.state, dtMs);
    this.state = out.state;
    out.hits.forEach((h) => this.stage.hit(h));
    out.outs.forEach((m: Marble) => this.knockOut(m));
    if (this.state.score !== before) this.ctx.report.score(this.state.score);
    if (this.state.phase === 'cleared') {
      this.stage.celebrate();
      this.sound.melody([523.25, 659.25, 783.99, 1046.5], 90, { type: 'sine' });
      this.sound.haptic('success');
    }
  }

  private knockOut(m: Marble): void {
    this.stage.knockOut(m);
    this.sound.tone({ hz: 600 + Math.random() * 200, ms: 90, type: 'triangle' });
    this.sound.haptic('selection');
  }

  private afterClear(dtMs: number): void {
    this.waitMs += dtMs;
    if (this.waitMs < CLEAR_WAIT_MS) return;
    this.waitMs = 0;
    this.state = nextLevel(this.state, this.ctx.rng(this.seed));
    this.reachLevel(this.state.level);
    this.ctx.report.score(this.state.score);
  }

  private afterOver(dtMs: number): void {
    this.waitMs += dtMs;
    if (this.waitMs < OVER_WAIT_MS) return;
    this.finish(this.state.score, {
      level: this.state.level,
      marblesOut: this.state.totalOut,
      bestShot: this.state.bestShot,
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.scale = scaleFor(view);
    const shake = this.stage.shake(this.scale);
    g.save();
    g.translate(shake.x, shake.y);
    drawGround(g, view, this.scale);
    this.stage.drawMarbles(g, this.scale, this.state.marbles);
    if (this.state.phase === 'aim') this.drawShooterReady(g);
    this.stage.drawParticles(g, this.scale);
    g.restore();
    drawHud(g, view, this.state);
  }

  private drawShooterReady(g: CanvasRenderingContext2D): void {
    if (this.pull) {
      const power = launchVelocity(this.pull.x, this.pull.y)?.power ?? 0;
      drawAim(g, this.scale, this.pull, power);
    }
    this.stage.drawShooter(g, this.scale, this.pull);
  }

  protected save(): unknown {
    return this.state?.phase === 'aim' ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
