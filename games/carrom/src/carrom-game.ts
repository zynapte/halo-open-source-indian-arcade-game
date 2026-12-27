import {
  CanvasGame,
  inside,
  SoundKit,
  type Point,
  type SavedRun,
  type View,
} from '@halo/game-utils';
import { playHits, sinkPieces, stepAngle } from './animation';
import { clampPull } from './aiming';
import { BotDriver } from './bot-driver';
import { shotFromPull, sliderLane } from './controls';
import { CONFIG } from './config';
import { resetStriker } from './logic/board-setup';
import { endTurn, finalScore, getPlayer, type GameState } from './logic/carrom-state';
import { SIDE_ANGLE, type Vec } from './logic/frame';
import { getPockets, isBoardMoving, stepSimulation, type PocketEvent } from './logic/physics';
import { freshRun, packCarrom, unpackCarrom, type CarromRun } from './snapshot';
import { drawFrameOf } from './view/draw-frame';
import { computeLayout, screenVecToBoard, sliderRatio, type Layout } from './view/layout';

const INTRO_MS = 6000;
const NOTICE_MS = 2400;
const END_MS = 2600;
const TURN_ANGLE_MS = 380;

/** Carrom: slide striker on baseline, drag anywhere to aim, release to flick. */
export class CarromGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<CarromRun> | null = null;
  private sound!: SoundKit;
  private layout!: Layout;
  private ratio = 0.5;
  private angle = 0;
  private viewSide: 'south' | 'north' | 'west' | 'east' = 'south';
  private pull: Vec | null = null;
  private pressAt: Point = { x: 0, y: 0 };
  private drag: 'none' | 'slider' | 'aim' = 'none';
  private pockets: PocketEvent[] = [];
  private bot = new BotDriver();
  private introMs = 0;
  private noticeMs = 0;
  private endMs = 0;
  private clockMs = 0;

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
  }
  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    const saved = resume ? this.saved : null;
    this.saved = null;
    this.elapsedMs = saved?.elapsedMs ?? 0;
    const run = saved?.state ?? freshRun(mode, seed);
    this.state = run.game;
    this.ratio = run.ratio;
    this.angle = run.angle;
    this.viewSide = run.viewSide;
    this.pockets = run.pockets;
    this.noticeMs = run.noticeMs;
    this.pull = null;
    this.drag = 'none';
    this.bot.reset();
    this.introMs = saved ? 0 : INTRO_MS;
    this.endMs = 0;
    if (!saved) this.placeStriker();
    this.ctx.report.score(saved ? finalScore(this.state) : 0);
  }

  protected save(): unknown {
    const { mode, seed, elapsedMs, ratio, viewSide, angle, pockets, noticeMs } = this;
    const state = { game: this.state, ratio, viewSide, angle, pockets, noticeMs };
    return packCarrom({ mode, seed, elapsedMs, state });
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.saved = unpackCarrom(saved);
    return this.saved;
  }

  private get shooter() {
    return getPlayer(this.state, this.state.activePlayer);
  }

  private canAct(): boolean {
    return this.state.phase === 'aim' && !this.shooter.isAI && this.introMs <= 0;
  }

  private placeStriker(): void {
    const range = CONFIG.baselineMaxX - CONFIG.baselineMinX;
    resetStriker(this.state.striker, this.shooter.side, CONFIG.baselineMinX + this.ratio * range);
  }

  private fire(vx: number, vy: number): void {
    const s = this.state.striker;
    s.vx = vx;
    s.vy = vy;
    this.state.phase = 'shooting';
    this.pockets = [];
    this.pull = null;
    this.sound.tone({ hz: 700, ms: 70, type: 'triangle', volume: 0.35 });
    this.sound.haptic('selection');
  }

  protected override onPress(at: Point): void {
    this.pressAt = at;
    if (this.introMs > 0) this.introMs = 0;
  }

  protected override onTap(at: Point): void {
    if (this.canAct() && inside(sliderLane(this.layout), at)) this.moveSlider(at.x);
  }

  protected override onDragStart(at: Point): void {
    if (!this.canAct()) return;
    this.drag = inside(sliderLane(this.layout), this.pressAt) ? 'slider' : 'aim';
    if (this.drag === 'slider') this.moveSlider(at.x);
  }

  private moveSlider(x: number): void {
    this.ratio = sliderRatio(this.layout.slider, x);
    this.placeStriker();
  }

  protected override onDragMove(at: Point): void {
    if (this.drag === 'slider') this.moveSlider(at.x);
    else if (this.drag === 'aim' && this.canAct()) {
      const v = { x: at.x - this.pressAt.x, y: at.y - this.pressAt.y };
      this.pull = clampPull(screenVecToBoard(this.layout, this.angle, v));
    }
  }

  protected override onDragEnd(): void {
    const pull = this.pull;
    const aiming = this.drag === 'aim';
    this.drag = 'none';
    this.pull = null;
    if (!aiming || !pull || !this.canAct()) return;
    const shot = shotFromPull(pull);
    if (shot) this.fire(shot.x, shot.y);
  }

  protected update(dtMs: number): void {
    this.clockMs += dtMs;
    this.noticeMs = Math.max(0, this.noticeMs - dtMs);
    this.angle = stepAngle(this.angle, SIDE_ANGLE[this.viewSide], dtMs, TURN_ANGLE_MS);
    sinkPieces(this.state, dtMs);
    if (this.state.phase === 'game-over') return this.waitEnd(dtMs);
    if (this.state.phase === 'shooting') return this.stepPhysics(Math.min(dtMs, 33) / 1000);
    if (this.shooter.isAI && this.introMs <= 0) this.botTurn(dtMs);
  }

  private stepPhysics(dt: number): void {
    const all = [...this.state.pieces, this.state.striker];
    const out = stepSimulation(all, dt, getPockets());
    playHits(this.sound, out.hits);
    if (out.pockets.length > 0) {
      this.pockets.push(...out.pockets);
      this.sound.tone({ hz: 260, ms: 140, type: 'triangle', volume: 0.4 });
      this.sound.haptic('tap');
    }
    if (!isBoardMoving(all)) this.finishShot();
  }

  private finishShot(): void {
    const before = this.state.activePlayer;
    endTurn(this.state, this.pockets);
    this.pockets = [];
    this.noticeMs = this.state.notice ? NOTICE_MS : 0;
    this.ctx.report.score(finalScore(this.state));
    if (this.state.phase === 'game-over') {
      this.endMs = END_MS;
      this.sound.melody([523, 659, 784, 1046], 110, { type: 'sine' });
      return;
    }
    if (!this.shooter.isAI) this.viewSide = this.shooter.side;
    if (this.state.activePlayer !== before) this.ratio = 0.5;
    this.placeStriker();
    this.bot.reset();
  }

  private botTurn(dtMs: number): void {
    const step = this.bot.step(this.state, dtMs);
    if (step.ratio !== null) {
      this.ratio = step.ratio;
      this.placeStriker();
    }
    this.pull = step.pull;
    if (step.shot) this.fire(step.shot.vx, step.shot.vy);
  }

  private waitEnd(dtMs: number): void {
    this.endMs -= dtMs;
    if (this.endMs > 0) return;
    const won = this.state.winner === 1;
    this.finish(finalScore(this.state), { won, shots: this.state.shots, mode: this.state.mode });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeLayout(view);
    const ui = {
      clockMs: this.clockMs,
      intro: this.introMs > 0,
      notice: this.state.notice,
      noticeAlpha: this.noticeMs / NOTICE_MS,
      canAct: this.canAct(),
    };
    drawFrameOf(g, {
      view,
      layout: this.layout,
      state: this.state,
      angle: this.angle,
      viewSide: this.viewSide,
      ratio: this.ratio,
      pull: this.pull,
      ui,
    });
  }
}
