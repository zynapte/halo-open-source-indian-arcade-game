import { CanvasGame, SoundKit, type Point, type View } from '@halo/game-utils';
import { CONFIG } from './config';
import { dist } from './logic/defenders';
import { createGame, finalScore, matchWinner, nextRaid, resumeGame, settle } from './logic/match';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { cpuInput, step } from './logic/raid';
import type { GameState, Pos } from './logic/types';
import { drawCourt, scaleFor, toWorld, type Scale } from './view/court';
import { drawBanner, drawHud } from './view/hud';
import { describe, hintFor } from './view/messages';
import { drawDefender, drawRaider, drawStick } from './view/players';

const PICK_RADIUS = 16;

/** Kabaddi: a twelve-raid match against the CPU. Raid by steering into their half, defend by sending tacklers. */
export class KabaddiGame extends CanvasGame {
  private state!: GameState;
  private sound!: SoundKit;
  private scale: Scale = { k: 3, x: 0, y: 0 };
  private stick: { from: Point; to: Point } | null = null;
  private pending: number[] = [];

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = createGame(mode, seed, this.ctx.rng(seed));
    this.stick = null;
    this.pending = [];
    this.ctx.report.score(this.state.points.you * CONFIG.scores.perPoint);
  }

  protected override onTap(at: Point): void {
    const s = this.state;
    if (s.phase !== 'raid' || s.role !== 'defend') return;
    const world = toWorld(this.scale, at.x, at.y);
    const ready = s.defenders.filter((d) => !d.out && d.mode === 'hold');
    const byTap = ready.filter((d) => dist(d, world) <= PICK_RADIUS);
    const pool = byTap.length > 0 ? byTap : ready;
    const from: Pos = byTap.length > 0 ? world : s.raider;
    const pick = [...pool].sort((a, b) => dist(a, from) - dist(b, from))[0];
    if (pick) this.pending.push(pick.id);
  }

  protected override onDragStart(at: Point): void {
    this.stick = { from: at, to: at };
  }

  protected override onDragMove(at: Point, from: Point): void {
    this.stick = { from, to: at };
  }

  protected override onDragEnd(): void {
    this.stick = null;
  }

  private moveVector(): Pos | null {
    if (!this.stick || this.state.role !== 'raid') return null;
    const dx = this.stick.to.x - this.stick.from.x;
    const dy = this.stick.to.y - this.stick.from.y;
    if (Math.hypot(dx, dy) < CONFIG.deadzone) return null;
    return { x: dx / CONFIG.stickRadius, y: dy / CONFIG.stickRadius };
  }

  protected update(dtMs: number): void {
    const s = this.state;
    if (s.phase === 'raid') this.runRaid(dtMs);
    else if (s.phase === 'between') this.wait(dtMs);
    else if (!this.finished) this.finishMatch();
  }

  private runRaid(dtMs: number): void {
    const before = this.state;
    const human = { move: this.moveVector(), charge: this.pending };
    this.pending = [];
    const out = step(before, dtMs, cpuInput(before, human));
    this.state = out.result ? settle(out.state, out.result) : out.state;
    if (out.state.touches > before.touches) this.touched();
    if (!before.held && out.state.held) this.sound.haptic('warning');
    if (out.result) this.raidEnded();
  }

  private touched(): void {
    this.sound.tone({ hz: 520, ms: 80, type: 'triangle' });
    this.sound.haptic('success');
  }

  private raidEnded(): void {
    const last = this.state.log[this.state.log.length - 1];
    this.ctx.report.score(this.state.points.you * CONFIG.scores.perPoint);
    const good = !!last && last.gained.you > last.gained.cpu;
    if (good) this.sound.melody([523.25, 659.25, 783.99], 90, { type: 'sine' });
    else this.sound.melody([260, 200], 120, { type: 'sawtooth', volume: 0.2 });
    this.sound.haptic(good ? 'success' : 'error');
  }

  private wait(dtMs: number): void {
    const betweenMs = this.state.betweenMs + dtMs;
    this.state =
      betweenMs >= CONFIG.betweenMs
        ? nextRaid(this.state, this.ctx.rng(this.seed))
        : { ...this.state, betweenMs };
  }

  private finishMatch(): void {
    const { points, log } = this.state;
    this.finish(finalScore(points), {
      result: matchWinner(points),
      you: points.you,
      cpu: points.cpu,
      tackles: log.filter((l) => l.gained.you > 0 && l.role === 'defend').length,
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const s = this.state;
    this.scale = scaleFor(view);
    drawCourt(g, view, this.scale);
    s.defenders.forEach((d) => drawDefender(g, this.scale, s, d));
    drawRaider(g, this.scale, s);
    if (this.stick && s.phase === 'raid' && s.role === 'raid')
      drawStick(g, this.stick.from, this.stick.to);
    drawHud(g, view, s, hintFor(s));
    const last = s.log[s.log.length - 1];
    if (s.phase !== 'raid' && last) {
      const text = describe(last);
      drawBanner(g, view, text.title, text.detail);
    }
  }

  protected save(): unknown {
    return this.state && this.state.phase !== 'over' ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = resumeGame(run, this.ctx.rng(run.seed));
    return { mode: run.mode, seed: run.seed };
  }
}
