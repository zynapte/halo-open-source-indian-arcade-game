import { motionReduced } from '@halo/game-utils';
import { PALETTE } from '../config';
import { escapeTip } from './arrow-draw';
import { easeLaunch } from './ease';
import type { BoardLayout } from './layout';
import { spawnTrailSpark, type Particle } from './particles';
import type { EscapingArrowAnim } from './renderer';

const SHAKE_DECAY = 9;

/** Frame clock, screen shake and trails: the "juice" around the board. */
export class SceneFx {
  time = 0;
  shake = 0;

  update(
    dtSec: number,
    escaping: readonly EscapingArrowAnim[],
    particles: Particle[],
    board: BoardLayout | null,
  ): void {
    this.time += dtSec;
    this.shake *= Math.exp(-dtSec * SHAKE_DECAY);
    if (!board) return;
    for (const anim of escaping) {
      const tip = escapeTip(anim.arrow, board, easeLaunch(anim.progress));
      if (!tip) continue;
      const tone = PALETTE.arrowTones[anim.arrow.colorIndex % PALETTE.arrowTones.length];
      spawnTrailSpark(particles, tip, tone?.bevel ?? PALETTE.accent);
    }
  }

  kick(strength: number): void {
    if (motionReduced()) return;
    this.shake = Math.max(this.shake, strength);
  }
}
