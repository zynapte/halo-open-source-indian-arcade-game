import {
  LADDER_KEY,
  CanvasGame,
  inside,
  livesFor,
  packRun,
  unpackRun,
  type SavedRun,
  type Point,
  type Rect,
  type View,
  motionReduced,
} from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { Sfx } from './audio';
import { CONFIG } from './config';
import { advance, clearTray, atLevel, createGame, give, tapCoin, tapItem } from './logic/game';
import { traySum } from './logic/orders';
import type { GameEvent, GameState } from './logic/types';
import { drawChange } from './view/change';
import { drawBag, drawCustomer, drawTile } from './view/draw';
import { drawHud } from './view/hud';
import { layoutFor } from './view/layout';
import { Pops } from './view/pops';

const OVER_WAIT_MS = 800;
const SHAKE_MS = 300;

/** Nukkad Nawab: serve the queue at a corner shop: fill the bag, then give back exact change. */
export class NukkadGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<GameState> | null = null;
  private rng!: Rng;
  private sound!: Sfx;
  private pops = new Pops();
  private overMs = 0;
  private shake = 0;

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
    const reputation = livesFor(this.livesMode, CONFIG.reputation);
    this.state = saved?.state ?? atLevel(createGame(mode, reputation), this.firstLevel());
    this.pops = new Pops();
    this.overMs = 0;
    this.shake = 0;
    this.ctx.report.score(this.state.score);
  }

  protected override onTap(at: Point): void {
    if (!this.state.alive) return;
    const lay = layoutFor(this.view);
    const hit = (r: Rect): boolean => inside(r, at);
    let events: GameEvent[] = [];
    if (this.state.phase === 'pick') {
      const item = lay.items.findIndex(hit);
      if (item >= 0) events = tapItem(this.state, item);
    } else if (this.state.phase === 'change') {
      const coin = lay.coins.findIndex(hit);
      if (coin >= 0) events = tapCoin(this.state, coin);
      else if (hit(lay.clear)) events = clearTray(this.state);
      else if (hit(lay.give)) events = give(this.state);
    }
    events.forEach((e) => this.react(e));
    this.ctx.report.score(this.state.score);
  }

  protected update(dtMs: number): void {
    this.reachLevel(this.state.level);
    this.pops.update(dtMs);
    this.shake = Math.max(0, this.shake - dtMs / SHAKE_MS);
    if (!this.state.alive) return this.afterOver(dtMs);
    advance(this.state, dtMs, this.rng).forEach((e) => this.react(e));
    this.ctx.report.score(this.state.score);
  }

  private react(e: GameEvent): void {
    const mid = this.view.width / 2;
    const y = layoutFor(this.view).card.y + 20;
    if (e.type === 'bag') {
      if (e.ok) this.sound.tap();
      else this.slip();
    } else if (e.type === 'tray') {
      this.sound.tap();
    } else if (e.type === 'wrongChange') {
      this.slip();
    } else if (e.type === 'served') {
      this.pops.add(mid, y, `+${e.sale + e.tip}${e.exact ? ' perfect' : ''}`, CONFIG.colors.good);
      this.sound.cash();
    } else if (e.type === 'leave') {
      this.pops.add(mid, y, 'Walked out', CONFIG.colors.bad);
      this.sound.leave();
    } else if (e.type === 'level') {
      this.pops.add(mid, y + 36, `Level ${e.level}`, CONFIG.colors.gold);
      this.sound.levelUp();
    } else if (e.type === 'over') {
      this.sound.over();
    }
  }

  private slip(): void {
    this.shake = motionReduced() ? 0 : 1;
    this.sound.wrong();
  }

  private afterOver(dtMs: number): void {
    this.overMs += dtMs;
    if (this.overMs < OVER_WAIT_MS) return;
    const s = this.state;
    this.finish(s.score, { served: s.served, level: s.level, bestTip: s.bestTip });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const s = this.state;
    const lay = layoutFor(view);
    g.fillStyle = CONFIG.colors.bg;
    g.fillRect(0, 0, view.width, view.height);
    drawHud(g, view, s);
    drawCustomer(g, lay.card, s.customer, this.shake);
    drawBag(g, lay.bag, s.bag);
    if (s.phase === 'change' && s.customer) {
      drawChange(g, lay, { change: s.customer.change, tray: s.tray, sum: traySum(s.tray) });
    } else {
      lay.items.forEach((rect, i) => drawTile(g, rect, i));
    }
    this.pops.draw(g);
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
