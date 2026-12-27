import { CampaignProgress, CanvasGame, livesFor, type Point, type View } from '@halo/game-utils';
import { GameAudio } from './audio';
import { KEY_ACTIONS, LEVELS_KEY, TIMING, type KeyAction } from './config';
import {
  createSessionState,
  finishSession,
  markSessionCleared,
  parseSnapshot,
  populateRoom,
  restoreFromSnapshot,
  retrySessionAfterGameOver,
  serializeSnapshot,
  type SavedGameState,
  type SessionState,
} from './game-snapshot';
import { roomStars } from './room-rules';
import * as act from './session-actions';
import { tryTapArrow } from './logic/grid';
import type { Cell, GameMode, StepOutcome } from './logic/types';
import { findTappedArrowCell } from './view/hit-arrow';
import { hitTestButton, type SceneLayout } from './view/layout';
import * as pt from './view/particles';
import { SceneFx } from './view/scene-fx';
import { renderScene } from './view/renderer';
import { SceneAnim } from './view/scene-anim';

export class ArrowEscapeGame extends CanvasGame {
  private s: SessionState = createSessionState('levels', '');
  private anim = new SceneAnim();
  private lastLayout: SceneLayout | null = null;
  private audio: GameAudio | null = null;
  private pendingLoad: SavedGameState | null = null;
  private fx = new SceneFx();
  private progress?: CampaignProgress;
  /** A hint was used in the current room, which caps its stars. */
  private hinted = false;

  protected override async onMount(): Promise<void> {
    this.progress = await CampaignProgress.endless(this.ctx.storage, LEVELS_KEY);
  }

  protected override onDestroy(): void {
    this.audio?.dispose();
  }

  protected override begin(mode: string, seed: string, resume: boolean): void {
    this.audio = new GameAudio(this.ctx.audio, this.ctx.haptics);
    const resolved: GameMode = mode === 'blitz' || mode === 'daily' ? mode : 'levels';
    this.s =
      resume && this.pendingLoad
        ? restoreFromSnapshot(this.pendingLoad)
        : createSessionState(resolved, seed, livesFor(this.livesMode, TIMING.maxLives));
    this.pendingLoad = null;
    this.hinted = false;
    if (resolved === 'levels') this.startOnLevel(resume);
    this.anim.reset(true);
  }

  /** A new run starts on the picked room, or else the first one not cleared yet. */
  private startOnLevel(resume: boolean): void {
    if (!resume) populateRoom(this.s, this.pickedLevel ?? this.progress?.startLevel ?? 1);
    this.pickedLevel = this.s.roomNumber;
  }

  protected override update(dtMs: number): void {
    const dt = Math.min(dtMs, TIMING.maxDtMs);
    const dtSec = dt / 1000;
    if (!this.s.gameOver) {
      this.s.elapsedMs += dt;
      if (this.s.mode === 'blitz' && this.s.winTimer <= 0 && act.tickBlitz(this.s, dt))
        this.finishGame('Time Up!', `${this.s.streak} rooms cleared · Tap to retry`);
    }
    act.tickHint(this.s, dtSec);
    this.anim.tick(dtSec);
    this.fx.update(dtSec, this.anim.escaping, this.anim.particles, this.lastLayout?.board ?? null);
    if (this.s.winTimer > 0 && (this.s.winTimer -= dtSec) <= 0) this.advanceAfterWin();
  }

  protected override draw(g: CanvasRenderingContext2D, view: View, alpha = 0): void {
    this.lastLayout = renderScene(g, view, {
      ...act.sceneProps(this.s),
      escaping: this.anim.interpolated(alpha),
      wiggle: this.anim.wiggle,
      particles: this.anim.particles,
      shake: this.fx.shake,
    });
  }

  protected override save(): unknown {
    return serializeSnapshot(this.s);
  }

  protected override load(saved: unknown): { mode: string; seed: string } | null {
    const parsed = parseSnapshot(saved);
    if (!parsed) return null;
    this.pendingLoad = parsed;
    return { mode: parsed.mode, seed: parsed.seed };
  }

  protected override onTap(at: Point): void {
    if (this.s.winTimer > 0 || !this.lastLayout) return;
    if (this.s.gameOver) return this.retryAfterGameOver();
    const btn = hitTestButton(at, this.lastLayout);
    if (btn) return this.runAction(btn);
    const cell = findTappedArrowCell(at, this.s.board.arrows, this.lastLayout.board);
    if (cell) this.handleCellTap(cell);
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (!pressed || this.s.winTimer > 0) return;
    if (this.s.gameOver) {
      if (key === 'r' || key === 'R' || key === 'Enter' || key === ' ') this.retryAfterGameOver();
      return;
    }
    const action = KEY_ACTIONS[key];
    if (action) this.runAction(action);
  }

  public resetCurrentRoom(): void {
    if (this.s.winTimer > 0) return;
    if (this.s.gameOver) return this.retryAfterGameOver();
    act.applyReset(this.s);
    this.ctx.report.score(this.s.score);
    this.restartFx();
  }

  private retryAfterGameOver(): void {
    this.s = retrySessionAfterGameOver(this.s);
    this.restartFx();
  }

  private restartFx(): void {
    this.anim.reset();
    this.audio?.playUndo();
  }

  private runAction(action: KeyAction): void {
    if (action === 'hint') {
      if (act.applyHint(this.s)) {
        this.hinted = true;
        this.audio?.playHint();
      }
    } else if (action === 'guide') {
      act.applyGuideToggle(this.s);
      this.audio?.playGuideToggle(this.s.showGuides);
    } else if (action === 'undo') {
      if (!act.applyUndo(this.s)) return;
      this.anim.wiggle = null;
      this.ctx.report.score(this.s.score);
      this.audio?.playUndo();
    } else {
      this.resetCurrentRoom();
    }
  }

  private handleCellTap(cell: Cell): void {
    const result = tryTapArrow(this.s.board, cell, this.s.mode === 'levels');
    if (result.outcome.kind === 'none') return;
    this.s.board = result.nextBoard;
    if (result.outcome.kind === 'blocked') this.handleBlockedOutcome(result.outcome);
    else this.handleEscapedOutcome(result.outcome);
  }

  private handleBlockedOutcome(outcome: Extract<StepOutcome, { kind: 'blocked' }>): void {
    this.anim.wiggle = { arrowId: outcome.arrow.id, blockerCell: outcome.blockerCell, progress: 0 };
    act.setStatus(this.s, 'Blocked!', 'danger');
    this.audio?.playBlocked();
    this.fx.kick(5);
    if (this.s.mode === 'levels' && outcome.livesLeft <= 0) {
      this.finishGame('Out of Lives', 'Tap anywhere or press R to Retry');
    }
  }

  private handleEscapedOutcome(outcome: Extract<StepOutcome, { kind: 'escaped' }>): void {
    const { arrow, rayLength, cleared } = outcome;
    if (this.s.hintArrowId === arrow.id) act.clearHint(this.s);
    this.anim.escaping.push({ arrow, progress: 0, rayLength });
    pt.spawnArrowExitSparks(this.anim.particles, arrow, this.lastLayout?.board ?? null);
    act.payEscape(this.s, rayLength);
    this.ctx.report.score(this.s.score);
    act.setStatus(this.s, 'Escaped!', 'accent');
    this.audio?.playEscape(rayLength);
    if (cleared) this.onCleared();
  }

  private onCleared(): void {
    markSessionCleared(this.s);
    if (this.s.mode === 'levels') this.recordClear();
    this.ctx.report.score(this.s.score);
    this.audio?.playRoomWin();
    this.fx.kick(3);
    if (this.lastLayout) pt.spawnConfettiBurst(this.anim.particles, this.lastLayout.board);
  }

  private recordClear(): void {
    const room = this.s.roomNumber;
    this.progress?.complete(room);
    this.progress?.recordStars(room, roomStars(this.s.board, this.livesMode, this.hinted));
  }

  private advanceAfterWin(): void {
    this.s.winTimer = 0;
    if (this.s.mode === 'daily') return this.finishGame('Daily Complete!', 'Tap to replay');
    populateRoom(this.s, this.s.roomNumber + 1);
    if (this.s.mode === 'levels') this.pickedLevel = this.s.roomNumber;
    this.hinted = false;
    this.anim.reset();
  }

  private finishGame(title: string, subtitle: string): void {
    finishSession(this.s, title, subtitle);
    if (this.s.board.lives <= 0) this.audio?.playGameOver();
    this.ctx.report.gameOver(act.runResult(this.s, false));
  }
}
