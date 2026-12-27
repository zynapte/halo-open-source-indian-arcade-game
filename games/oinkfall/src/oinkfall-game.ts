import {
  LADDER_KEY,
  CanvasGame,
  livesFor,
  packRun,
  unpackRun,
  type Point,
  type SavedRun,
  type View,
} from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { Sfx } from './audio';
import { CONFIG } from './config';
import { advance, createGame, atLevel } from './logic/game';
import type { GameEvent, GameState } from './logic/types';
import { frameFor, groundY, worldX } from './view/frame';
import { Fx } from './view/fx';
import { drawHud } from './view/hud';
import { drawItem } from './view/items';
import { drawPig } from './view/pig';
import { drawSky } from './view/sky';

const OVER_WAIT_MS = 700;
const KEY_STEER = 24;
const SQUASH_MS = 160;

/** Oinkfall: slide the piggy bank under the falling coins, dodge the hammers and fill the bank. */
export class OinkfallGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<GameState> | null = null;
  private rng!: Rng;
  private sound!: Sfx;
  private fx = new Fx();
  private targetX: number | null = null;
  private keyDir = 0;
  private overMs = 0;
  private squash = 0;

  protected override async onMount(): Promise<void> {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    const saved = resume ? this.saved : null;
    this.saved = null;
    this.elapsedMs = saved?.elapsedMs ?? 0;
    this.rng = this.ctx.rng(seed);
    const lives = livesFor(this.livesMode, CONFIG.lives);
    this.state = saved?.state ?? atLevel(createGame(mode, lives), this.firstLevel());
    this.reachLevel(this.state.level);
    this.fx = new Fx();
    this.targetX = null;
    this.overMs = 0;
    this.squash = 0;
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
    this.fx.update(dtMs);
    this.squash = Math.max(0, this.squash - dtMs / SQUASH_MS);
    if (!this.state.alive) return this.afterOver(dtMs);
    const target = this.keyDir ? this.state.pigX + this.keyDir * KEY_STEER : this.targetX;
    const input = { targetX: target, dtMs, groundY: groundY(this.view) };
    advance(this.state, input, this.rng).forEach((e) => this.react(e));
    this.reachLevel(this.state.level);
    this.ctx.report.score(this.state.score);
  }

  private react(e: GameEvent): void {
    if (e.type === 'catch') {
      const gold = e.kind === 'gold';
      this.fx.burst(e.x, e.y, CONFIG.colors[e.kind], { count: gold ? 14 : 8, speed: 26 });
      this.fx.pop(e.x, e.y - 6, `+${e.points}`, CONFIG.colors[e.kind]);
      this.squash = 1;
      if (gold) this.sound.gold();
      else this.sound.coin(e.combo);
    } else if (e.type === 'miss') {
      this.sound.miss();
    } else if (e.type === 'crack') {
      this.fx.burst(e.x, e.y, '#FF6FA5', { count: 18, speed: 40 });
      this.sound.crack();
    } else if (e.type === 'level') {
      this.fx.pop(CONFIG.width / 2, 40, `Level ${e.level}  +${e.bonus}`, CONFIG.colors.good);
      this.sound.levelUp();
    } else {
      this.sound.over();
    }
  }

  private afterOver(dtMs: number): void {
    this.overMs += dtMs;
    if (this.overMs < OVER_WAIT_MS) return;
    const s = this.state;
    this.finish(s.score, { level: s.level, coins: s.coinsCaught, bestStreak: s.bestStreak });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const s = this.state;
    const f = frameFor(view);
    drawSky(g, view, s.time);
    s.items.forEach((item) => drawItem(g, f, item, s.time));
    drawPig(
      g,
      f,
      { x: s.pigX, ground: groundY(view) },
      { hits: s.maxLives - s.lives, squash: this.squash },
    );
    this.fx.draw(g, f);
    drawHud(g, view, s);
  }

  protected save(): unknown {
    if (!this.state.alive) return null;
    const { mode, seed, elapsedMs, state } = this;
    return packRun({ mode, seed, elapsedMs, state });
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.saved = unpackRun(saved, (mode) => createGame(mode));
    return this.saved;
  }
}
