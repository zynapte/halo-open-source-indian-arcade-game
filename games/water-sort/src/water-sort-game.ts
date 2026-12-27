import { CanvasGame, inside, type Point, type Rect, type View } from '@halo/game-utils';
import { WaterSortAudio } from './audio';
import { CONFIG, LEVELS_KEY } from './config';
import { WaterSortGameLogic } from './logic/game';
import { calculatePourCount, canPour, isTubeCompleted, topColor } from './logic/puzzle';
import type { SavedRun, TubeState } from './logic/types';
import { buildHud } from './view/hud-model';
import { computeBoardLayout, hitTestTube, type BoardLayout } from './view/layout';
import { ParticleSystem } from './view/particles';
import type { PourAnimationState } from './view/pour-animation';
import { renderGame } from './view/renderer';
import { TubeEffects, type FxWorld } from './view/tube-effects';

export class WaterSortGame extends CanvasGame {
  private logic = new WaterSortGameLogic('levels');
  private audio!: WaterSortAudio;
  private particles = new ParticleSystem();
  private selectedTubeId: number | null = null;
  private anim: PourAnimationState | null = null;
  private layout!: BoardLayout;
  private undoBtn: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private restartBtn: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private timeLeftMs: number | null = null;
  private blitzUndos: number = CONFIG.blitzUndos;
  private effects = new TubeEffects();

  private world(): FxWorld {
    return {
      tubes: this.logic.tubes,
      layout: this.layout,
      anim: this.anim,
      selectedId: this.selectedTubeId,
      won: this.logic.won,
      particles: this.particles,
    };
  }

  protected override async onMount(): Promise<void> {
    this.audio = new WaterSortAudio(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LEVELS_KEY, 'levels');
  }

  protected override begin(mode: string, seed: string, resume: boolean): void {
    // A resumed run keeps the board `load` restored.
    if (!resume) this.logic = new WaterSortGameLogic(mode);
    this.selectedTubeId = null;
    this.anim = null;
    this.effects.clear();
    this.particles.clear();
    // A resumed run keeps the clock and undos `load` restored.
    if (!resume) {
      this.blitzUndos = CONFIG.blitzUndos;
      this.timeLeftMs = mode === 'blitz' ? CONFIG.blitzDurationMs : null;
    }
    if (!resume) this.startLevel(this.firstLevel());
    else this.reachLevel(this.logic.level);
    this.ctx.report.score(this.logic.score);
  }

  private completePour(): void {
    if (!this.anim) return;
    const move = this.logic.pour(this.anim.move.from, this.anim.move.to);
    this.anim = null;
    this.selectedTubeId = null;

    if (move) {
      this.ctx.report.score(this.logic.score);
      const target = this.logic.tubes.find((t) => t.id === move.to);
      if (target) {
        this.effects.poured(this.world(), target, move.color);
        if (isTubeCompleted(target)) this.audio.cork();
      }
      if (this.logic.won) {
        this.audio.win();
        this.particles.burstWin({ x: this.view.width / 2, y: this.view.height / 2 });
        if (this.mode === 'levels') this.ladder?.complete(this.logic.level);
      }
    }
  }

  protected override update(dtMs: number): void {
    const dt = Math.min(dtMs, 50) / 1000;
    this.particles.update(dt);
    this.effects.update(this.world(), dt);

    if (this.timeLeftMs !== null && !this.logic.won) {
      this.timeLeftMs = Math.max(0, this.timeLeftMs - dtMs);
      if (this.timeLeftMs === 0) {
        this.ctx.report.gameOver({
          score: this.logic.score,
          durationMs: CONFIG.blitzDurationMs,
          mode: this.mode,
          seed: this.seed,
        });
      }
    }

    if (this.anim) {
      this.anim.progress += dtMs / CONFIG.pourDurationMs;
      if (this.anim.progress >= 1) {
        this.completePour();
      }
    }
  }

  protected override draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeBoardLayout(view, this.logic.tubes.length);
    const hud = buildHud({
      logic: this.logic,
      mode: this.mode,
      blitzUndos: this.blitzUndos,
      timeLeftMs: this.timeLeftMs,
      pouring: this.anim !== null,
      effects: this.effects,
    });
    const controls = renderGame(g, view, {
      tubes: this.logic.tubes,
      selectedTubeId: this.selectedTubeId,
      anim: this.anim,
      hud,
      layout: this.layout,
      particles: this.particles,
      fx: this.effects.map,
      time: this.effects.time,
    });
    this.undoBtn = controls.undoBtn;
    this.restartBtn = controls.restartBtn;
  }

  private startPour(source: TubeState, target: TubeState, fromBounds: Rect, toBounds: Rect): void {
    const count = calculatePourCount(source, target);
    this.anim = {
      move: { from: source.id, to: target.id, color: topColor(source)!, count },
      fromBounds,
      toBounds,
      sourceTube: source,
      targetTube: target,
      progress: 0,
    };
    this.audio.pour();
  }

  private selectTube(tube: TubeState): void {
    if (tube.segments.length > 0 && !isTubeCompleted(tube)) {
      this.selectedTubeId = tube.id;
      this.audio.select();
    } else {
      this.audio.error();
      this.selectedTubeId = null;
    }
  }

  private handleTubeTap(tLayout: { id: number; bounds: Rect }): void {
    const target = this.logic.tubes.find((t) => t.id === tLayout.id);
    if (!target) return;
    if (this.selectedTubeId === target.id) {
      this.selectedTubeId = null;
      return;
    }
    const sel = this.selectedTubeId;
    const source = this.logic.tubes.find((t) => t.id === sel);
    const fromLayout = this.layout.tubes.find((t) => t.id === sel);
    if (source && fromLayout && canPour(source, target)) {
      this.startPour(source, target, fromLayout.bounds, tLayout.bounds);
      return;
    }
    this.selectTube(target);
  }

  protected override onTap(at: Point): void {
    if (this.anim) return;

    if (this.logic.won) return this.startLevel(this.logic.level + 1);

    if (inside(this.undoBtn, at)) {
      if (this.mode === 'blitz' && this.blitzUndos <= 0) return;
      if (this.logic.undo()) {
        if (this.mode === 'blitz') this.blitzUndos--;
        this.selectedTubeId = null;
        this.audio.select();
      }
      return;
    }

    if (inside(this.restartBtn, at)) return this.startLevel(this.logic.level);

    const hit = hitTestTube(this.layout.tubes, at);
    if (hit) this.handleTubeTap(hit);
    else this.selectedTubeId = null;
  }

  private startLevel(level: number): void {
    this.reachLevel(level);
    this.logic.initLevel(level, this.ctx.rng(this.seed + String(level)));
    this.selectedTubeId = null;
  }

  protected override save(): unknown {
    return {
      snapshot: this.logic.serialize(),
      timeLeftMs: this.timeLeftMs,
      blitzUndos: this.blitzUndos,
    };
  }

  protected override load(saved: unknown): { mode: string; seed: string } | null {
    const data = saved as SavedRun | null;
    if (!data?.snapshot) return null;
    this.logic = new WaterSortGameLogic(data.snapshot.mode);
    this.logic.restore(data.snapshot);
    this.timeLeftMs = data.timeLeftMs ?? null;
    this.blitzUndos = data.blitzUndos ?? CONFIG.blitzUndos;
    return { mode: data.snapshot.mode, seed: this.seed };
  }
}
