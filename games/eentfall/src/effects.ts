import type { LockResult } from './logic/state';
import type { SoundEffects } from './audio';
import type { GameRenderer } from './view/renderer';
import type { ParticleSystem } from './view/particles';

const BIG_COLOR = '#22D3EE';
const PLAIN_COLOR = '#FACC15';
const LEVEL_COLOR = '#10B981';
const TEXT_LIFT = 40;

/** Particles, banners and sounds for a piece lock. */
export function showLock(
  result: LockResult,
  parts: { renderer: GameRenderer; particles: ParticleSystem; sound: SoundEffects },
): void {
  const { renderer, particles, sound } = parts;
  if (result.linesCleared === 0 && result.spin === 'none') {
    sound.lock();
    return;
  }
  sound.lineClear(result.linesCleared, result.spin);
  const center = renderer.boardCenter();
  const big = result.linesCleared === 4 || result.spin !== 'none' || result.perfect;
  if (result.label)
    particles.addText(center.x, center.y, result.label, big ? BIG_COLOR : PLAIN_COLOR);
  for (const row of result.clearedRows) {
    const { y, x1, x2 } = renderer.rowSpan(row);
    particles.burstRow(y, x1, x2);
  }
  if (result.levelUp) {
    sound.levelUp();
    particles.addText(center.x, center.y - TEXT_LIFT, 'LEVEL UP', LEVEL_COLOR);
  }
}
