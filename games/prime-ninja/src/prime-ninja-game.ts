import {
  LADDER_KEY,
  CanvasGame,
  livesFor,
  unpackRun,
  type Point,
  type SavedRun,
  type View,
} from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { Sfx } from './audio';
import { CONFIG } from './config';
import { reserveIds } from './logic/spawner';
import { advance, atLevel, createGame, onStrokeEnd, slice } from './logic/game';
import { evaluateComeback, loadPlayerRecord, savePlayerRecord } from './logic/persistence';
import { packNinjaRun } from './snapshot';
import type { BladePoint, GameState, PlayerRecord, SliceAction } from './logic/types';
import { drawBladeTrail } from './view/blade';
import { drawDojo } from './view/dojo';
import { drawFloatingTexts, drawHud, drawParticles } from './view/hud';
import { drawTarget } from './view/target';

const OVER_WAIT_MS = 800;

export class PrimeNinjaGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<GameState> | null = null;
  private rng!: Rng;
  private sound!: Sfx;
  private record: PlayerRecord = { lastPlayedMs: 0, streakDays: 0, highestLevel: 1, totalRuns: 0 };
  private bladePoints: BladePoint[] = [];
  private lastPoint: Point | null = null;
  private overMs = 0;
  private swishCooldownMs = 0;
  private lastLevel = 1;

  protected override async onMount(): Promise<void> {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
    void loadPlayerRecord(this.ctx.storage).then((rec) => {
      this.record = rec;
    });
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.rng = this.ctx.rng(seed);
    const saved = resume ? this.saved : null;
    this.saved = null;
    this.elapsedMs = saved?.elapsedMs ?? 0;
    this.state = saved?.state ?? atLevel(this.newState(mode, seed), this.firstLevel());
    if (saved) reserveIds(this.state);
    this.bladePoints = [];
    this.lastPoint = null;
    this.overMs = 0;
    this.swishCooldownMs = 0;
    this.lastLevel = this.state.level;
    this.ctx.report.score(this.state.score);
  }

  private newState(mode: string, seed: string): GameState {
    const check = evaluateComeback(this.record, Date.now());
    return createGame(mode, seed, check.isComeback, livesFor(this.livesMode, CONFIG.maxStrikes));
  }

  protected override onPress(at: Point): void {
    const now = performance.now();
    this.bladePoints.push({ x: at.x, y: at.y, t: now });
    this.lastPoint = at;
  }

  protected override onDragStart(at: Point): void {
    const now = performance.now();
    this.bladePoints.push({ x: at.x, y: at.y, t: now });
    if (this.lastPoint) this.doSlice(this.lastPoint, at);
    this.lastPoint = at;
  }

  protected override onDragMove(at: Point): void {
    const now = performance.now();
    if (this.lastPoint) {
      const dist = Math.hypot(at.x - this.lastPoint.x, at.y - this.lastPoint.y);
      if (dist > 35 && this.swishCooldownMs <= 0) {
        this.sound.swish();
        this.swishCooldownMs = 180;
      }
      const steps = Math.min(4, Math.max(1, Math.floor(dist / 14)));
      for (let s = 1; s <= steps; s += 1) {
        const t = s / steps;
        const ix = this.lastPoint.x + (at.x - this.lastPoint.x) * t;
        const iy = this.lastPoint.y + (at.y - this.lastPoint.y) * t;
        this.bladePoints.push({ x: ix, y: iy, t: now });
      }
      this.doSlice(this.lastPoint, at);
    } else {
      this.bladePoints.push({ x: at.x, y: at.y, t: now });
    }

    if (this.bladePoints.length > CONFIG.bladeMaxPoints) {
      this.bladePoints.splice(0, this.bladePoints.length - CONFIG.bladeMaxPoints);
    }
    this.lastPoint = at;
  }

  protected override onDragEnd(at: Point): void {
    if (this.lastPoint) this.doSlice(this.lastPoint, at);
    this.endStroke();
  }

  protected override onRelease(_at: Point): void {
    this.endStroke();
  }

  protected override onTap(at: Point): void {
    const p1 = { x: at.x - 6, y: at.y - 6 };
    const p2 = { x: at.x + 6, y: at.y + 6 };
    const now = performance.now();
    this.bladePoints.push({ x: p1.x, y: p1.y, t: now }, { x: p2.x, y: p2.y, t: now });
    this.doSlice(p1, p2);
    this.endStroke();
  }

  private endStroke(): void {
    if (this.state) onStrokeEnd(this.state);
    this.lastPoint = null;
  }

  private doSlice(p1: Point, p2: Point): void {
    if (!this.state || this.state.status !== 'playing') return;
    const actions = slice(this.state, p1, p2, this.rng);
    actions.forEach((a) => this.react(a));
    if (this.state.level > this.lastLevel) {
      this.sound.levelUp(this.state.level);
      this.lastLevel = this.state.level;
    }
  }

  private react(action: SliceAction): void {
    if (action.type === 'prime') {
      if (action.isGolden) this.sound.sliceGolden();
      else this.sound.slicePrime(action.combo);
    } else if (action.type === 'composite') {
      this.sound.wrongComposite(action.absorbed);
    } else if (action.type === 'bomb') {
      this.sound.bombExplode();
    } else if (action.type === 'freeze') {
      this.sound.freezeTime();
    } else if (action.type === 'frenzy') {
      this.sound.frenzyStart();
    } else if (action.type === 'shield') {
      this.sound.shieldUp();
    } else if (action.type === 'miss') {
      this.sound.miss(action.absorbed);
    }
  }

  private onGameOver(): void {
    this.sound.gameOver();
    void savePlayerRecord(this.ctx.storage, this.record, this.state.level, Date.now());
    this.finish(this.state.score, {
      primesCut: this.state.primesCut,
      compositesCut: this.state.compositesCut,
      maxCombo: this.state.maxCombo,
      level: this.state.level,
    });
  }

  protected update(dtMs: number): void {
    this.reachLevel(this.state.level);
    if (this.swishCooldownMs > 0) this.swishCooldownMs -= dtMs;

    if (this.state.status === 'gameover') {
      this.overMs += dtMs;
      if (this.overMs >= OVER_WAIT_MS && !this.finished) this.onGameOver();
      return;
    }

    const { width, bottom } = this.view;
    const safeDt = Math.min(dtMs, 33);
    const actions = advance(this.state, safeDt, { w: width, bottom }, this.rng);
    actions.forEach((a) => this.react(a));
    if (this.state.level > this.lastLevel) {
      this.sound.levelUp(this.state.level);
      this.lastLevel = this.state.level;
    }

    this.ctx.report.score(this.state.score);
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    g.save();
    if (this.state.shakeMagnitude > 0) {
      const mag = this.state.shakeMagnitude;
      g.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawDojo(g, view, this.state.splatters);
    for (const target of this.state.targets) drawTarget(g, target);
    drawParticles(g, this.state.particles);
    drawFloatingTexts(g, this.state.floatingTexts);
    drawBladeTrail(g, this.bladePoints, performance.now(), CONFIG.bladeTrailDurationMs);
    drawHud(g, view, this.state);
    g.restore();
  }

  protected save(): unknown {
    if (this.state.status !== 'playing') return null;
    const { mode, seed, elapsedMs, state } = this;
    return packNinjaRun({ mode, seed, elapsedMs, state });
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.saved = unpackRun(saved, (mode, seed) => createGame(mode, seed));
    return this.saved;
  }
}
