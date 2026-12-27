import { CampaignProgress, CanvasGame, inside, type Point, type View } from '@halo/game-utils';
import { BillyAudio } from './audio';
import { GAME_TIMINGS, KEY_ACTIONS, LEVELS_KEY, SCORING } from './config';
import {
  captureStep,
  createTopHudInfo,
  emitBustParticles,
  packBillySave,
  parseBillySave,
  resolveSwipe,
  resolveTapDir,
} from './game-snapshot';
import { campaignRoomScore, clearBlitzRoom, newBlitz, type BlitzState } from './logic/blitz';
import { createBoardFromLevel, stepBoard, undoBoard } from './logic/game';
import { generateBlitzLevel, getCampaignLevel } from './logic/levels';
import { startRun } from './logic/modes';
import { buildRoom } from './logic/room-generator';
import type {
  BoardState,
  Direction,
  EquationMatch,
  GameModeId,
  LevelDefinition,
  StepOutcome,
} from './logic/types';
import { boardCenter, cellCenter, computeBoardLayout, type BoardLayout } from './view/layout';
import { ParticleSystem } from './view/particles';
import {
  createAnimState,
  renderGameScene,
  startTween,
  updateAnimState,
  type AnimState,
} from './view/renderer';

export class SumShoverGame extends CanvasGame {
  private levelDef: LevelDefinition = getCampaignLevel(1);
  private board: BoardState = createBoardFromLevel(this.levelDef);
  private anim: AnimState = createAnimState(this.board);
  private particles = new ParticleSystem();
  private audio?: BillyAudio;
  private progress?: CampaignProgress;
  private layout!: BoardLayout;
  private blitz: BlitzState = newBlitz('session');
  private totalScore = 0;
  private lastBustedExpression: string | null = null;

  protected override async onMount(): Promise<void> {
    this.audio = new BillyAudio(this.ctx.audio, this.ctx.haptics);
    this.progress = await CampaignProgress.endless(this.ctx.storage, LEVELS_KEY);
  }
  protected override onDestroy(): void {
    this.audio?.dispose();
  }

  protected override begin(mode: string, seed: string, resume: boolean): void {
    this.mode = mode;
    this.seed = seed;
    this.particles.clear();
    if (resume) {
      if (mode === 'levels') this.pickedLevel = this.levelDef.number;
      return;
    }
    this.totalScore = 0;
    const run = startRun(mode, seed, this.pickedLevel ?? this.progress?.startLevel ?? 1);
    if (mode === 'levels') this.pickedLevel = run.level.number;
    this.levelDef = run.level;
    if (run.blitz) this.blitz = run.blitz;
    this.resetBoard();
    this.ctx.report.score(0);
  }

  private resetBoard(): void {
    this.board = createBoardFromLevel(this.levelDef);
    this.anim = createAnimState(this.board);
    this.lastBustedExpression = null;
  }

  private resetCurrentRoom(): void {
    if (this.finished) return;
    if (this.mode === 'blitz' && this.blitz.timeLeft <= 0) this.begin(this.mode, this.seed, false);
    else this.resetBoard();
  }

  private move(dir: Direction): void {
    if (this.finished) return;
    const before = captureStep(this.board);
    const outcome = stepBoard(this.board, dir);
    if (outcome.blocked) {
      this.audio?.playThud();
      return;
    }
    if (!outcome.moved) return;
    startTween(this.anim, before);
    this.applyOutcome(outcome);
  }

  private applyOutcome(outcome: StepOutcome): void {
    if (outcome.pushed) this.audio?.playPush();
    else this.audio?.playStep();
    if (outcome.busted.length > 0) this.handleBust(outcome.busted);
    if (outcome.unlockedChest) this.anim.chestBounceTimer = GAME_TIMINGS.chestBounceSec;
    if (outcome.won) this.handleRoomWon();
  }

  private handleBust(busted: EquationMatch[]): void {
    this.audio?.playBust();
    this.anim.shakeTimer = GAME_TIMINGS.shakeDurationSec;
    this.lastBustedExpression = busted.map((m) => m.expression).join(' & ');
    emitBustParticles(this.particles, this.layout, busted);
    if (this.mode === 'blitz') {
      this.blitz.score += busted.length * SCORING.blitzBustScore;
      this.ctx.report.score(this.blitz.score);
    }
  }

  private handleRoomWon(): void {
    this.audio?.playWin();
    this.particles.announce('Room cleared!', boardCenter(this.layout));
    if (this.mode === 'blitz') {
      clearBlitzRoom(this.blitz, this.board.moves);
      this.ctx.report.score(this.blitz.score);
      this.levelDef = generateBlitzLevel(this.blitz.roomsCleared + 1, this.blitz.seed);
      this.resetBoard();
      return;
    }
    this.totalScore += campaignRoomScore(this.board.moves);
    if (this.mode === 'levels') this.progress?.complete(this.levelDef.number);
    this.ctx.report.score(this.totalScore);
    if (this.mode === 'levels') {
      this.pickedLevel = this.levelDef.number + 1;
      this.levelDef = buildRoom(this.pickedLevel, this.seed).level;
      this.resetBoard();
      return;
    }
    this.endRun(this.totalScore, this.elapsedMs);
  }

  private endRun(score: number, durationMs: number): void {
    this.finished = true;
    this.ctx.report.gameOver({ score, durationMs, mode: this.mode, seed: this.seed });
  }

  private undo(): void {
    if (this.finished) return;
    const before = captureStep(this.board);
    if (!undoBoard(this.board)) return;
    startTween(this.anim, before);
    this.audio?.playUndo();
  }

  protected override update(dtMs: number): void {
    const dtSec = Math.min(dtMs, 50) / 1000;
    updateAnimState(this.anim, dtSec);
    this.particles.update(dtSec);
    if (this.mode !== 'blitz' || this.finished) return;
    this.blitz.timeLeft = Math.max(0, this.blitz.timeLeft - dtSec);
    const full = GAME_TIMINGS.blitzDurationSec * 1000;
    if (this.blitz.timeLeft === 0) this.endRun(this.blitz.score, full);
  }

  protected override draw(g: CanvasRenderingContext2D, view: View): void {
    const { board, anim, particles, levelDef, blitz } = this;
    const { top, bottom } = view;
    const size = { canvasWidth: view.width, canvasHeight: view.height, top, bottom };
    const layout = computeBoardLayout({ ...size, cols: board.width, rows: board.height });
    this.layout = layout;
    const lastBusted = this.lastBustedExpression;
    const hudInfo = createTopHudInfo({ mode: this.mode, levelDef, board, blitz, lastBusted });
    renderGameScene(g, { board, layout, anim, particles, hudInfo });
  }

  protected override onTap(at: Point): void {
    if (inside(this.layout.undoBtn, at)) return this.undo();
    if (inside(this.layout.restartBtn, at)) return this.resetCurrentRoom();
    // Tap anywhere on the screen: Billy walks toward the tap.
    const dir = resolveTapDir(at, cellCenter(this.layout, this.board.player), this.layout.tileSize);
    if (dir) this.move(dir);
  }

  protected override onDragEnd(at: Point, from: Point): void {
    const dir = resolveSwipe(at, from, SCORING.minSwipePx);
    if (dir) this.move(dir);
  }

  protected override onKey(key: string, pressed: boolean): void {
    const action = pressed ? KEY_ACTIONS[key.toLowerCase()] : undefined;
    if (action === 'undo') this.undo();
    else if (action === 'reset') this.resetCurrentRoom();
    else if (action) this.move(action);
  }

  protected override save(): unknown {
    const { blitz, levelDef, board, totalScore } = this;
    return packBillySave({
      mode: this.mode as GameModeId,
      levelNumber: levelDef.number,
      board,
      blitzTimeLeft: blitz.timeLeft,
      blitzScore: blitz.score,
      blitzRoomsCleared: blitz.roomsCleared,
      totalScore,
      levelDef,
    });
  }

  protected override load(saved: unknown): { mode: string; seed: string } | null {
    const s = parseBillySave(saved);
    if (!s) return null;
    this.mode = s.mode;
    this.levelDef = s.levelDef ?? getCampaignLevel(s.levelNumber);
    this.board = s.board;
    const { blitzTimeLeft: timeLeft, blitzScore: score, blitzRoomsCleared: roomsCleared } = s;
    this.blitz = { timeLeft, score, roomsCleared, seed: this.seed };
    this.totalScore = s.totalScore;
    this.anim = createAnimState(this.board);
    return { mode: this.mode, seed: this.seed };
  }
}
