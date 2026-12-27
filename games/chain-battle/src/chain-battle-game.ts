import { CanvasGame, SoundKit, type Point, type View } from '@halo/game-utils';
import { CONFIG } from './config';
import { capacityOf, cloneCells, type Cell } from './logic/board';
import type { Step } from './logic/engine';
import { chooseMove } from './logic/ai';
import { createGame, finalScore, play, sizeOf, type GameState } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { cellAt, drawFlight, drawGrid, drawOrbs, geometry, type Geo } from './view/board-view';
import { colorOf, drawFooter, drawPlayers } from './view/hud';

interface Anim {
  steps: Step[];
  /** Board before the wave currently flying. */
  prev: Cell[];
  index: number;
  t: number;
  seat: number;
}

const stepLength = (index: number): number =>
  Math.max(CONFIG.minStepMs, CONFIG.stepMs - index * CONFIG.stepSpeedUp);

/** Chain Reaction: place orbs, trigger explosions and capture the whole board. */
export class ChainBattleGame extends CanvasGame {
  private state!: GameState;
  private sound!: SoundKit;
  private geo!: Geo;
  private display: Cell[] = [];
  private anim: Anim | null = null;
  private aiWaitMs = 0;
  private overWaitMs = 0;
  private time = 0;

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = createGame(mode, seed);
    this.display = this.state.cells;
    this.anim = null;
    this.aiWaitMs = CONFIG.aiThinkMs;
    this.overWaitMs = 0;
    this.ctx.report.score(finalScore(this.state));
  }

  protected override onTap(at: Point): void {
    if (this.anim || this.finished || this.state.winner !== null) return;
    if (this.state.kinds[this.state.turn] !== 'human' || !this.geo) return;
    const index = cellAt(this.geo, at.x, at.y);
    if (index < 0) return;
    if (!this.commit(index)) this.sound.haptic('error');
  }

  /** Apply a move and start its explosion animation. */
  private commit(index: number): boolean {
    const before = this.state;
    const out = play(before, index);
    if (!out) return false;
    const pre = cloneCells(before.cells);
    const cell = pre[index] as Cell;
    pre[index] = { owner: before.turn, count: cell.count + 1 };
    this.state = out.state;
    this.display = out.steps.length > 0 ? pre : out.state.cells;
    this.anim =
      out.steps.length > 0
        ? { steps: out.steps, prev: pre, index: 0, t: 0, seat: before.turn }
        : null;
    this.sound.tone({ hz: 300, ms: 60, type: 'triangle' });
    this.sound.haptic('tap');
    this.ctx.report.score(finalScore(this.state));
    if (!this.anim) this.aiWaitMs = CONFIG.aiThinkMs;
    return true;
  }

  protected update(dtMs: number): void {
    this.time += dtMs;
    if (this.anim) return this.stepAnim(dtMs, this.anim);
    if (this.state.winner !== null) return this.stepOver(dtMs);
    if (this.state.kinds[this.state.turn] === 'ai') this.stepAi(dtMs);
  }

  private stepAnim(dtMs: number, anim: Anim): void {
    anim.t += dtMs;
    if (anim.t < stepLength(anim.index)) return;
    const done = anim.steps[anim.index] as Step;
    anim.prev = done.cells;
    anim.index++;
    anim.t = 0;
    if (anim.index < anim.steps.length) return this.burstFx(anim.index);
    this.anim = null;
    this.display = this.state.cells;
    this.aiWaitMs = CONFIG.aiThinkMs;
    if (this.state.winner !== null)
      this.sound.melody([523.25, 659.25, 783.99, 1046.5], 100, { type: 'sine' });
  }

  private burstFx(index: number): void {
    this.sound.tone({ hz: Math.min(900, 260 + index * 45), ms: 90, type: 'square', volume: 0.12 });
    this.sound.haptic(index < 3 ? 'selection' : 'tap');
  }

  private stepAi(dtMs: number): void {
    this.aiWaitMs -= dtMs;
    if (this.aiWaitMs > 0) return;
    const rng = this.ctx.rng(`${this.seed}-${this.state.turns}`);
    const index = chooseMove(this.state, this.state.level, rng);
    if (index < 0 || !this.commit(index)) this.aiWaitMs = CONFIG.aiThinkMs;
  }

  private stepOver(dtMs: number): void {
    this.overWaitMs += dtMs;
    if (this.overWaitMs < CONFIG.overMs || this.finished) return;
    const s = this.state;
    this.finish(finalScore(s), {
      won: s.winner === 0,
      winner: s.winner,
      turns: s.turns,
      chain: s.stats.bestChain,
    });
  }

  /** Board shown while a wave flies: exploding cells have already shed their orbs. */
  private shown(): Cell[] {
    const anim = this.anim;
    if (!anim) return this.display;
    const burst = (anim.steps[anim.index] as Step).exploding;
    const cells = cloneCells(anim.prev);
    for (const i of burst) {
      const c = cells[i] as Cell;
      c.count -= capacityOf(sizeOf(this.state), i);
    }
    return cells;
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.geo = geometry(view, sizeOf(this.state));
    g.fillStyle = CONFIG.colors.bg;
    g.fillRect(0, 0, view.width, view.height);
    drawPlayers(g, view, this.state);
    drawGrid(g, this.geo);
    drawOrbs(g, this.geo, this.shown(), this.time);
    const anim = this.anim;
    if (anim) {
      const burst = (anim.steps[anim.index] as Step).exploding;
      drawFlight(g, this.geo, burst, {
        color: colorOf(anim.seat),
        t: Math.min(1, anim.t / stepLength(anim.index)),
      });
    }
    drawFooter(g, view, this.state);
  }

  protected save(): unknown {
    return this.state && this.state.winner === null ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
