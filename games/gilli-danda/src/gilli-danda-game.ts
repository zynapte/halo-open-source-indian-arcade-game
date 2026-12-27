import { CanvasGame, SoundKit, type Point, type View } from '@halo/game-utils';
import { CONFIG } from './config';
import { createGame, nextAttempt, swing, tick, tip, type GameState } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { GilliFx } from './view/fx';
import { drawMeter, drawPrompt, drawTop } from './view/hud';
import {
  cameraFor,
  drawBatter,
  drawDistanceMarks,
  drawFielders,
  drawGilli,
  drawHitBand,
  drawSky,
} from './view/scene';

/** Gilli Danda: tip the gilli up on the meter, swing as it falls, and send it past the fielders. */
export class GilliDandaGame extends CanvasGame {
  private state!: GameState;
  private sound!: SoundKit;
  private fx = new GilliFx();
  private waitMs = 0;

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = createGame(mode, seed, this.ctx.rng(seed));
    this.fx.clear();
    this.waitMs = 0;
    this.ctx.report.score(this.state.score);
  }

  protected override onTap(_at: Point): void {
    this.press();
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (pressed && (key === ' ' || key === 'Enter')) this.press();
  }

  private press(): void {
    const before = this.state;
    if (before.phase === 'tip') this.state = tip(before);
    else if (before.phase === 'air') this.state = swing(before);
    else if (before.phase === 'result') this.waitMs = CONFIG.resultMs;
    if (this.state !== before) this.feedback(before);
  }

  private feedback(before: GameState): void {
    const s = this.state;
    if (before.phase === 'tip' && s.phase === 'air') {
      this.sound.tone({ hz: 360 + s.tipQ * 200, ms: 90, type: 'triangle' });
    } else if (s.phase === 'flight') {
      this.sound.tone({ hz: 180, ms: 140, type: 'square', volume: 0.3 });
      const cam = cameraFor(this.view, s);
      const strikeX = cam.pitX + 16;
      const strikeY = cam.groundY - CONFIG.hitHeight * cam.scale;
      const isPerfect = s.tipQ >= CONFIG.perfectAt && s.swingQ >= CONFIG.perfectAt;
      this.fx.strike(strikeX, strikeY, isPerfect);
    }
    if (s.phase === 'result') this.announce();
    this.sound.haptic(s.phase === 'flight' ? 'heavy' : 'tap');
  }

  /** Sound and haptics for how the turn ended. */
  private announce(): void {
    const last = this.state.attempts[this.state.attempts.length - 1];
    this.ctx.report.score(this.state.score);
    if (last?.outcome === 'hit') {
      this.sound.melody([523.25, 659.25, 783.99], 90, { type: 'sine' });
      this.sound.haptic('success');
      const cam = cameraFor(this.view, this.state);
      this.fx.dust(cam.pitX + last.distance * cam.scale, cam.groundY);
    } else {
      this.sound.melody([240, 190], 120, { type: 'sawtooth', volume: 0.2 });
      this.sound.haptic('error');
    }
  }

  protected update(dtMs: number): void {
    this.fx.update(dtMs);
    const before = this.state.phase;
    this.state = tick(this.state, dtMs);
    if (before !== 'result' && this.state.phase === 'result') this.announce();
    if (this.state.phase === 'result') this.advance(dtMs);
    else if (this.state.phase === 'over') {
      this.finish(this.state.score, {
        best: Math.max(0, ...this.state.attempts.map((a) => a.distance)),
      });
    }
  }

  private advance(dtMs: number): void {
    this.waitMs += dtMs;
    if (this.waitMs < CONFIG.resultMs) return;
    this.waitMs = 0;
    this.state = nextAttempt(this.state, this.ctx.rng(this.seed));
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const cam = cameraFor(view, this.state);
    drawSky(g, view, cam);
    drawDistanceMarks(g, cam);
    drawFielders(g, cam, this.state);
    if (this.state.phase === 'air') drawHitBand(g, cam);
    drawBatter(g, cam, this.state);
    this.fx.draw(g);
    drawGilli(g, cam, this.state);
    drawTop(g, view, this.state);
    if (this.state.phase === 'tip') drawMeter(g, view, this.state);
    drawPrompt(g, view, this.state);
  }

  protected save(): unknown {
    return this.state && this.state.phase !== 'over' ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
