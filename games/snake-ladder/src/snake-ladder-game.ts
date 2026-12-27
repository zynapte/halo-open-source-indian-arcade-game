import { CanvasGame, SoundKit, type Point, type View } from '@halo/game-utils';
import { CONFIG } from './config';
import { cellOf } from './logic/board';
import {
  confirm,
  cpuTurn,
  createGame,
  finalScore,
  reroll,
  roll,
  type GameState,
  type Move,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { DiceControl } from './dice-control';
import { Director } from './director';
import { Mover } from './mover';
import { boardGeometry, drawCells, drawLinks, type Geometry } from './view/board-view';
import { drawToken } from './view/tokens';
import { actionAt, computeControls, drawActions, type Controls } from './view/buttons';
import { colorOf, drawHeader, drawInfo, hintFor } from './view/hud-view';

const bg = (g: CanvasRenderingContext2D, view: View): void => {
  const sky = g.createLinearGradient(0, 0, 0, view.height);
  sky.addColorStop(0, CONFIG.colors.bgTop);
  sky.addColorStop(0.6, CONFIG.colors.bg);
  g.fillStyle = sky;
  g.fillRect(0, 0, view.width, view.height);
};

/** Snake & Ladder against a CPU: roll, choose to keep or reroll, race to exactly 100. */
export class SnakeLadderGame extends CanvasGame {
  private state!: GameState;
  private mover = new Mover();
  private director = new Director();
  private sound!: SoundKit;
  private geo!: Geometry;
  private controls!: Controls;
  private dice = new DiceControl();
  private shown = 1;
  private cpuWaitMs = 0;
  private overWaitMs = 0;

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
    void this.dice.shake.attach();
    this.dice.bindSound(this.sound);
  }

  protected override onDestroy(): void {
    this.dice.shake.detach();
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = createGame(mode, seed, this.ctx.rng(seed));
    this.mover = new Mover();
    this.director = new Director();
    this.state.pos.forEach((square, seat) => this.mover.place(seat, square));
    this.dice.shake.reset();
    this.shown = this.state.lastRoll || 1;
    this.cpuWaitMs = this.state.phase === 'cpu' ? CONFIG.cpuThinkMs : 0;
    this.overWaitMs = 0;
    this.ctx.report.score(this.state.pos[0] ?? 0);
  }

  /** Desktop stand-in for shaking the phone: tap S a few times. */
  protected override onKey(key: string, pressed: boolean): void {
    if (pressed && key.toLowerCase() === 's') this.dice.shake.nudge(0.2);
  }

  private canPress(): boolean {
    return !!this.controls && !this.mover.busy && !this.dice.rolling && !this.finished;
  }

  /** Holding the roll button charges the shake; letting go throws the die. */
  protected override onPress(at: Point): void {
    if (this.canPress() && actionAt(this.controls, at, this.state) === 'roll')
      this.dice.beginHold();
  }

  protected override onRelease(): void {
    const power = this.dice.endHold();
    if (power === null || !this.canPress()) return;
    const rng = this.ctx.rng(this.seed);
    this.throwDice((p) => roll(this.state, rng, p), power);
  }

  protected override onTap(at: Point): void {
    if (!this.canPress()) return;
    const action = actionAt(this.controls, at, this.state);
    if (action === 'reroll') {
      const rng = this.ctx.rng(this.seed);
      this.throwDice((p) => reroll(this.state, rng, p), 0);
    } else if (action === 'move') this.movePlayer();
  }

  private throwDice(change: (power: number) => GameState, power: number): void {
    const next = change(power);
    if (next === this.state) return;
    this.state = next;
    this.shown = next.lastRoll;
    this.dice.start(power);
    this.sound.tone({ hz: 240, ms: 80, type: 'square', volume: 0.12 });
    this.sound.haptic('tap');
  }

  private movePlayer(): void {
    const out = confirm(this.state);
    if (!out) return;
    this.state = out.state;
    this.animate(out.move);
  }

  private animate(move: Move): void {
    this.mover.walk(move.who, move);
    if (this.state.kinds[move.who] === 'cpu') {
      this.shown = move.roll;
      this.dice.start(0);
    }
    this.director.onMove(move);
    this.sound.tone({ hz: 330, ms: 60, type: 'triangle' });
    this.ctx.report.score(this.state.pos[move.who] ?? 0);
    if (move.via === 'ladder') this.sound.melody([440, 554, 659], 90, { type: 'sine' });
    if (move.via === 'snake')
      this.sound.melody([300, 240, 180], 110, { type: 'sawtooth', volume: 0.2 });
    this.sound.haptic(
      move.via === 'snake' ? 'warning' : move.via === 'ladder' ? 'success' : 'selection',
    );
    if (this.state.phase === 'cpu') this.cpuWaitMs = CONFIG.cpuThinkMs;
    if (this.state.phase === 'over') this.overWaitMs = CONFIG.cpuThinkMs;
  }

  protected update(dtMs: number): void {
    this.mover.update(dtMs);
    this.director.update(dtMs, this.mover, this.geo);
    this.updateDice(dtMs);
    if (this.mover.busy || this.dice.rolling) return;
    if (this.state.phase === 'cpu') this.stepCpu(dtMs);
    else if (this.state.phase === 'over') this.stepOver(dtMs);
  }

  /** Run the die animation and sensors; a finished shake rolls the die by itself. */
  private updateDice(dtMs: number): void {
    const mine = this.state.phase === 'idle' && !this.mover.busy && !this.finished;
    const power = this.dice.update(dtMs, mine && !this.dice.rolling);
    if (power === null) return;
    const rng = this.ctx.rng(this.seed);
    this.throwDice((p) => roll(this.state, rng, p), power);
  }

  private stepCpu(dtMs: number): void {
    this.cpuWaitMs -= dtMs;
    if (this.cpuWaitMs > 0) return;
    const out = cpuTurn(this.state, this.ctx.rng(this.seed));
    if (!out) return;
    this.state = out.state;
    this.animate(out.move);
  }

  private stepOver(dtMs: number): void {
    this.overWaitMs -= dtMs;
    if (this.overWaitMs > 0 || this.finished) return;
    this.finish(finalScore(this.state), {
      won: this.state.winner === 0,
      winner: this.state.winner,
      turns: this.state.turns[0],
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.geo = boardGeometry(view);
    this.controls = computeControls(view, this.geo);
    bg(g, view);
    drawHeader(g, view, this.state);
    drawCells(g, this.geo, cellOf);
    drawLinks(g, {
      geo: this.geo,
      board: this.state.board,
      cellOf,
      time: this.elapsedMs / 1000,
      strike: this.director.strike,
    });
    this.drawTokens(g);
    this.director.fx.draw(g);
    const lucky = this.state.phase === 'idle' && this.state.mode !== 'daily';
    this.dice.draw(g, this.controls, this.shown, lucky);
    drawInfo(g, this.controls.info, this.state, hintFor(this.state));
    drawActions(g, this.controls, this.state, this.dice.look(this.mover.busy));
  }

  private drawTokens(g: CanvasRenderingContext2D): void {
    const count = this.state.kinds.length;
    const spacing = count > 2 ? 0.2 : 0.18;
    this.state.kinds.forEach((_, seat) => {
      const active = seat === this.state.turn && this.state.phase !== 'over' && !this.mover.busy;
      drawToken(
        g,
        this.geo,
        { spot: this.mover.spot(seat), pose: this.mover.pose(seat) },
        {
          color: colorOf(seat),
          offset: (seat - (count - 1) / 2) * spacing,
          label: String(seat + 1),
          radius: count > 2 ? 0.2 : 0.3,
          time: this.elapsedMs / 1000,
          active,
        },
      );
    });
  }

  protected save(): unknown {
    return this.state && this.state.phase !== 'over' && !this.mover.busy
      ? serializeRun(this.state)
      : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
