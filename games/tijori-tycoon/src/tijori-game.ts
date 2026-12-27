import {
  CanvasGame,
  inside,
  packRun,
  unpackRun,
  type Point,
  type SavedRun,
  type View,
} from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { Sfx } from './audio';
import { CONFIG } from './config';
import { advance, createGame, decide } from './logic/game';
import type { GameEvent, GameState } from './logic/types';
import { drawFile } from './view/file';
import { drawHud } from './view/hud';
import { label, panel } from './view/kit';
import { layoutFor } from './view/layout';
import { drawResult } from './view/result';

const OVER_WAIT_MS = 400;
const C = CONFIG.colors;

/** Tijori Tycoon: read each applicant's file and approve or reject the loan before the clock runs out. */
export class TijoriGame extends CanvasGame {
  private state!: GameState;
  private saved: SavedRun<GameState> | null = null;
  private rng!: Rng;
  private sound!: Sfx;
  private overMs = 0;
  private ending = false;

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
    this.state = saved?.state ?? createGame(mode, this.rng);
    this.overMs = 0;
    this.ending = false;
    this.ctx.report.score(this.state.score);
  }

  protected override onTap(at: Point): void {
    if (this.state.phase !== 'decide' || !this.state.alive) return;
    const lay = layoutFor(this.view);
    if (inside(lay.approve, at)) this.choose(true);
    else if (inside(lay.reject, at)) this.choose(false);
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (!pressed || this.state.phase !== 'decide') return;
    if (key === 'ArrowRight') this.choose(true);
    else if (key === 'ArrowLeft') this.choose(false);
  }

  private choose(approved: boolean): void {
    decide(this.state, approved, this.rng).forEach((e) => this.react(e));
    this.ctx.report.score(this.state.score);
  }

  protected update(dtMs: number): void {
    if (this.ending) return this.afterOver(dtMs);
    advance(this.state, dtMs, this.rng).forEach((e) => this.react(e));
    this.ctx.report.score(this.state.score);
  }

  private react(e: GameEvent): void {
    if (e.type === 'decided') {
      this.sound.stamp();
      if (e.outcome.defaulted) this.sound.defaulted();
      else if (e.outcome.approved) this.sound.repaid();
      else if (e.outcome.good) this.sound.good();
    } else if (e.type === 'over') {
      this.ending = true;
      this.sound.over();
    }
  }

  private afterOver(dtMs: number): void {
    this.overMs += dtMs;
    if (this.overMs < OVER_WAIT_MS) return;
    const s = this.state;
    this.finish(s.score, {
      correct: s.correct,
      bestStreak: s.bestStreak,
      vault: Math.round(s.capital),
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const s = this.state;
    const lay = layoutFor(view);
    g.fillStyle = C.bg;
    g.fillRect(0, 0, view.width, view.height);
    drawHud(g, view, s, lay.timer);
    drawFile(g, lay.card, s.applicant);
    if (s.outcome) drawResult(g, lay.card, s.outcome);
    const live = s.phase === 'decide';
    panel(g, lay.reject, live ? C.bad : C.panel2);
    panel(g, lay.approve, live ? C.good : C.panel2);
    const mid = (r: { x: number; y: number; w: number; h: number }) => ({
      x: r.x + r.w / 2,
      y: r.y + r.h / 2,
    });
    label(g, 'Reject', mid(lay.reject), { font: '800 20px', color: '#FFFFFF', align: 'center' });
    label(g, 'Approve', mid(lay.approve), {
      font: '800 20px',
      color: live ? '#0c3b22' : C.muted,
      align: 'center',
    });
  }

  protected save(): unknown {
    if (!this.state.alive) return null;
    const { mode, seed, elapsedMs, state } = this;
    return packRun({ mode, seed, elapsedMs, state });
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.saved = unpackRun(saved, (mode, seed) => createGame(mode, this.ctx.rng(seed)));
    return this.saved;
  }
}
