import {
  CanvasGame,
  packRun,
  unpackRun,
  type Point,
  type SavedRun,
  type View,
} from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { Sfx } from './audio';
import { CONFIG } from './config';
import { advance, createGame, type GameEvent, type GameState } from './logic/game';
import { drawBall } from './view/ball';
import { Fx } from './view/fx';
import { frameFor, viewHeight, worldX } from './view/frame';
import { drawHud } from './view/hud';
import { drawCoin, drawHazard, drawPlatform } from './view/objects';
import { drawSky } from './view/sky';

const OVER_WAIT_MS = 700;
const KEY_STEER = 30;
const TRAIL_SPEED = 50;

/** Bounce: the ball never stops bouncing; steer it onto platforms, grab coins and dodge the spikes. */
export class BounceGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<GameState> | null = null;
  private rng!: Rng;
  private sound!: Sfx;
  private fx = new Fx();
  private targetX: number | null = null;
  private keyDir = 0;
  private overMs = 0;

  protected override onMount(): void {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    const saved = resume ? this.saved : null;
    this.saved = null;
    this.elapsedMs = saved?.elapsedMs ?? 0;
    this.rng = this.ctx.rng(seed);
    this.state = saved?.state ?? createGame(mode, seed, this.rng);
    this.fx = new Fx();
    this.targetX = null;
    this.overMs = 0;
    this.ctx.report.score(this.state.score);
  }

  private steerTo(at: Point): void {
    this.targetX = worldX(this.view, at.x);
  }

  protected override onTap(at: Point): void {
    this.steerTo(at);
  }

  protected override onDragStart(at: Point): void {
    this.steerTo(at);
  }

  protected override onDragMove(at: Point): void {
    this.steerTo(at);
  }

  protected override onKey(key: string, pressed: boolean): void {
    const dir = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
    if (dir === 0) return;
    this.keyDir = pressed ? dir : this.keyDir === dir ? 0 : this.keyDir;
  }

  protected update(dtMs: number): void {
    if (!this.state.alive) return this.afterDeath(dtMs);
    const target = this.keyDir ? this.state.ball.x + this.keyDir * KEY_STEER : this.targetX;
    const input = { targetX: target, dtMs, viewH: viewHeight(this.view) };
    const events = advance(this.state, input, this.rng);
    events.forEach((e) => this.react(e));
    const { ball } = this.state;
    if (Math.abs(ball.vy) > TRAIL_SPEED && Math.random() < 0.5) this.fx.trail(ball);
    this.fx.update(dtMs);
    this.ctx.report.score(this.state.score);
  }

  private react(e: GameEvent): void {
    if (e.type === 'bounce') {
      this.fx.bounce(e, CONFIG.colors[e.kind]);
      if (e.kind === 'spring') this.sound.spring();
      else this.sound.bounce(this.state.maxY);
    } else if (e.type === 'coin') {
      this.fx.burst(e, { color: CONFIG.colors.coin, count: 10, speed: 30 });
      this.sound.coin();
    } else if (e.type === 'break') {
      this.fx.burst(e, { color: CONFIG.colors.breakable, count: 12, speed: 26, gravity: 90 });
      this.sound.crack();
    } else {
      this.fx.burst(e, { color: '#FF8A3D', count: 24, speed: 46 });
      this.sound.die();
    }
  }

  private afterDeath(dtMs: number): void {
    this.fx.update(dtMs);
    this.overMs += dtMs;
    if (this.overMs < OVER_WAIT_MS) return;
    this.finish(this.state.score, {
      height: Math.floor(this.state.maxY),
      coins: this.state.coinsTaken,
      bounces: this.state.bounces,
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const s = this.state;
    const f = frameFor(view, s.camY);
    drawSky(g, view, s.camY, s.time);
    s.world.platforms.forEach((p) => drawPlatform(g, f, p, s.time));
    s.world.coins.forEach((c) => drawCoin(g, f, c, s.time));
    s.world.hazards.forEach((h) => drawHazard(g, f, h, s.time));
    if (s.alive) drawBall(g, f, s.ball);
    this.fx.draw(g, f);
    drawHud(g, view, s);
  }

  protected save(): unknown {
    if (!this.state.alive) return null;
    const { mode, seed, elapsedMs, state } = this;
    return packRun({ mode, seed, elapsedMs, state });
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.saved = unpackRun(saved, (mode, seed) => createGame(mode, seed, this.ctx.rng(seed)));
    return this.saved;
  }
}
