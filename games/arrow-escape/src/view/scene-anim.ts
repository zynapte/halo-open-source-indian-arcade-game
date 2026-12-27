import { TIMING } from '../config';
import { tickSceneAnimations, type Particle } from './particles';
import type { EscapingArrowAnim, WiggleAnim } from './renderer';

const STEP_SEC = 1 / 60;

/** The moving parts of the scene: arrows on their way out, the blocked-arrow wiggle and the particles. */
export class SceneAnim {
  escaping: EscapingArrowAnim[] = [];
  wiggle: WiggleAnim | null = null;
  particles: Particle[] = [];

  /** Drop the arrows and wiggle in flight (a new room, a retry); particles only for a whole new run. */
  reset(withParticles = false): void {
    this.escaping = [];
    this.wiggle = null;
    if (withParticles) this.particles = [];
  }

  /** Escaping arrows advanced to the current display frame, between two fixed steps. */
  interpolated(alpha: number): EscapingArrowAnim[] {
    const ahead = (alpha * STEP_SEC) / TIMING.escapeDurationSec;
    return this.escaping.map((a) => ({ ...a, progress: Math.min(1, a.progress + ahead) }));
  }

  tick(dtSec: number): void {
    const { escaping, wiggle, particles } = this;
    this.wiggle = tickSceneAnimations({ escaping, wiggle, particles, dtSec });
  }
}
