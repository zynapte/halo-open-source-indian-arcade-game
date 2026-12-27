import { CanvasGame, type View } from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { DashAudio } from './audio';
import { createInitialState, stepGameState } from './logic/game-state';
import { restoreSavedState, serializeState } from './logic/persistence';
import type { DashState, StepEvents } from './logic/types';
import { ParticleSystem } from './view/particles';
import { renderDash } from './view/renderer';

function fallbackRng(): Rng {
  return {
    next: () => 0.5,
    int: (min) => min,
    chance: () => false,
    pick: (items) => items[0]!,
    shuffle: (items) => [...items],
    fork: () => fallbackRng(),
  };
}

export class RangHopGame extends CanvasGame {
  private rng!: Rng;
  private state!: DashState;
  private audioHelper!: DashAudio;
  private particles = new ParticleSystem();
  private pendingJump = false;
  private trailTimer = 0;

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.rng = this.ctx.rng(seed);
    if (!resume || !this.state) {
      this.state = createInitialState(this.rng);
      this.particles.clear();
    }
    this.audioHelper = new DashAudio(this.ctx.audio, this.ctx.haptics);
    this.pendingJump = false;
    this.trailTimer = 0;
  }

  private handleStepEvents(events: StepEvents): void {
    if (events.jumped) this.audioHelper.jump();
    if (events.starCollected) {
      this.audioHelper.star();
      this.particles.spawnStarBurst(this.state.player.x, this.state.player.y);
    }
    if (events.colorSwitched) {
      this.audioHelper.colorSwitch();
      this.particles.spawnColorSwitchBurst(this.state.player.x, this.state.player.y);
    }
    if (events.shattered) {
      this.audioHelper.shatter();
      this.particles.spawnShatter(
        this.state.player.x,
        this.state.player.y,
        this.state.player.color,
      );
      this.finish(this.state.score, { stars: this.state.starsCollected });
    }
  }

  private updateTrail(dtMs: number): void {
    if (!this.state.hasStarted || !this.state.player.alive) return;
    this.trailTimer += dtMs;
    if (this.trailTimer >= 40) {
      this.trailTimer = 0;
      this.particles.spawnTrail(this.state.player.x, this.state.player.y, this.state.player.color);
    }
  }

  protected update(dtMs: number): void {
    if (this.finished) return;
    const wantsJump = this.pendingJump;
    this.pendingJump = false;

    const scale = this.view.width / 360;
    const viewH = (this.view.bottom - this.view.top) / scale;
    const events = stepGameState(this.state, { wantsJump, dtMs, viewH }, this.rng);

    this.handleStepEvents(events);
    this.updateTrail(dtMs);
    this.particles.update(Math.min(2.5, dtMs / 16.667));

    if (!events.shattered) {
      this.ctx.report.score(this.state.score);
    }
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    renderDash(g, this.state, this.particles, { view, timeMs: this.elapsedMs });
  }

  protected override onTap(): void {
    this.pendingJump = true;
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (pressed && (key === ' ' || key === 'ArrowUp' || key === 'Enter')) {
      this.pendingJump = true;
    }
  }

  protected save(): unknown {
    return serializeState(this.state);
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    this.state = createInitialState(this.rng ?? fallbackRng());
    const ok = restoreSavedState(this.state, saved);
    return ok ? { mode: this.mode, seed: this.seed } : null;
  }

  protected override onDestroy(): void {
    this.audioHelper?.dispose();
    this.particles.clear();
  }
}
