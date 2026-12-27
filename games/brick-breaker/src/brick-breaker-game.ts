import type { Rng } from '@halo/game-sdk';
import {
  CampaignProgress,
  CanvasGame,
  livesFor,
  packRun,
  unpackRun,
  type Point,
  type SavedRun,
  type View,
} from '@halo/game-utils';
import { Sfx } from './audio';
import { LEVELS_KEY } from './config';
import { CONFIG, FIELD, isLaunchKey, paddleTop, parseDirectionKey } from './config';
import { advance, createGame, loadBoard, type PlayerInput } from './logic/game';
import type { GameState } from './logic/types';
import { handleGameEvent } from './reactions';
import { drawBalls, drawLasers, drawPowerupDrops } from './view/draw-ball';
import { drawBoard } from './view/draw-board';
import { drawBricks } from './view/draw-bricks';
import { drawHud } from './view/draw-hud';
import { drawPaddle } from './view/draw-paddle';
import { ParticleSystem } from './view/particles';
import { computeViewport, fieldHeightFor, toVirtualPoint } from './view/viewport';

const OVER_WAIT_MS = 1000;

export class BrickBreakerGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<GameState> | null = null;
  private rng!: Rng;
  private sound!: Sfx;
  private particles = new ParticleSystem();
  private targetX: number | null = null;
  private keyDir = 0;
  private launchRequested = false;
  private overMs = 0;
  private progress!: CampaignProgress;

  protected override async onMount(): Promise<void> {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
    this.progress = await CampaignProgress.endless(this.ctx.storage, LEVELS_KEY);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    const saved = resume ? this.saved : null;
    this.saved = null;
    this.elapsedMs = saved?.elapsedMs ?? 0;
    FIELD.height = fieldHeightFor(this.view);
    this.rng = this.ctx.rng(seed);
    this.state = saved?.state ?? this.newState(mode, seed);
    if (saved) this.settlePaddle();
    if (this.state.mode === 'campaign') this.pickedLevel = this.state.levelIndex + 1;
    this.particles = new ParticleSystem();
    this.targetX = null;
    this.keyDir = 0;
    this.launchRequested = false;
    this.overMs = 0;
    this.ctx.report.score(this.state.score);
  }

  private newState(mode: string, seed: string): GameState {
    const lives = livesFor(this.livesMode, CONFIG.lives.starting);
    const state = createGame(mode, seed, this.ctx.rng(seed), lives);
    if (mode !== 'campaign') return state;
    state.levelIndex = (this.pickedLevel ?? this.progress.startLevel) - 1;
    loadBoard(state, this.rng);
    return state;
  }

  protected override onTap(at: Point): void {
    const v = toVirtualPoint(at, this.view);
    this.targetX = v.x - this.state.paddle.w / 2;
    this.launchRequested = true;
  }

  protected override onDragStart(at: Point): void {
    const v = toVirtualPoint(at, this.view);
    this.targetX = v.x - this.state.paddle.w / 2;
  }

  protected override onDragMove(at: Point): void {
    const v = toVirtualPoint(at, this.view);
    this.targetX = v.x - this.state.paddle.w / 2;
  }

  protected override onKey(key: string, pressed: boolean): void {
    const k = key.toLowerCase();
    const dir = parseDirectionKey(k);
    if (dir !== 0) {
      this.updateKeyDirection(dir, pressed);
      return;
    }
    if (pressed && isLaunchKey(k)) {
      this.launchRequested = true;
    }
  }

  private updateKeyDirection(dir: number, pressed: boolean): void {
    if (pressed) {
      this.keyDir = dir;
    } else if (this.keyDir === dir) {
      this.keyDir = 0;
    }
  }

  /** A cleared wall is remembered, and a restart replays the one now on screen. */
  private trackLevel(): void {
    const level = this.state.levelIndex + 1;
    if (this.state.mode !== 'campaign' || level === this.pickedLevel) return;
    this.pickedLevel = level;
    this.progress.reach(level);
  }

  protected update(dtMs: number): void {
    this.particles.update(dtMs);
    if (this.state.status === 'game_over') {
      this.overMs += dtMs;
      if (this.overMs >= OVER_WAIT_MS && !this.finished) {
        this.finish(this.state.score, {
          level: this.state.levelIndex + 1,
          broken: this.state.stats.bricksBroken,
          powerups: this.state.stats.powerupsTaken,
        });
      }
      return;
    }

    let target = this.targetX;
    if (this.keyDir !== 0) {
      target = this.state.paddle.x + this.keyDir * (CONFIG.paddle.speed * (dtMs / 1000));
    }

    const input: PlayerInput = {
      targetX: target,
      launchRequested: this.launchRequested,
      dtMs,
    };
    this.launchRequested = false;

    const events = advance(this.state, input, this.rng);
    this.trackLevel();
    for (const ev of events) {
      handleGameEvent(ev, this.sound, this.particles);
    }
    this.ctx.report.score(this.state.score);
  }

  /** The field is as tall as the screen; when the screen changes size, keep the paddle on the floor. */
  private syncField(view: View): void {
    const height = fieldHeightFor(view);
    if (height === FIELD.height) return;
    FIELD.height = height;
    this.settlePaddle();
  }

  private settlePaddle(): void {
    this.state.paddle.y = paddleTop();
    for (const ball of this.state.balls) {
      if (ball.attached) ball.y = this.state.paddle.y - ball.radius - 1;
    }
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.syncField(view);
    g.fillStyle = CONFIG.colors.bg;
    g.fillRect(0, 0, view.width, view.height);
    const { scale, offsetX, offsetY } = computeViewport(view);
    g.save();
    g.translate(offsetX, offsetY);
    g.scale(scale, scale);

    const s = this.state;
    drawBoard(g, s.activeEffects.shield, s.timeMs);
    drawBricks(g, s.bricks, s.timeMs);
    drawPaddle(g, s.paddle, s.activeEffects.laserMs > 0, s.timeMs);
    drawBalls(g, s.balls);
    drawLasers(g, s.lasers);
    drawPowerupDrops(g, s.powerups);
    this.particles.draw(g);
    drawHud(g, s);

    g.restore();
  }

  protected save(): unknown {
    const { mode, seed, elapsedMs, state } = this;
    const untouched = state.status === 'ready' && state.score === 0;
    if (untouched || state.status === 'game_over') return null;
    return packRun({ mode, seed, elapsedMs, state });
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.saved = unpackRun(saved, (mode, seed) => this.newState(mode, seed));
    return this.saved;
  }
}
