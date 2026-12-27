import type { SoundEffects } from './audio';
import { CONFIG } from './config';
import type { PopEvent } from './logic/types';
import type { Layout } from './view/layout';
import type { ParticleSystem } from './view/particles';

export interface RewardFx {
  layout: Layout;
  particles: ParticleSystem;
  sound: SoundEffects;
}

/** Level ups, new primes, combo milestones and board clears each get their own message and sound. */
export function playReward(event: PopEvent, fx: RewardFx): void {
  const { board } = fx.layout;
  const at = { x: board.x + board.w / 2, y: board.y + board.h * 0.42 };
  const { accent, prime } = CONFIG.colors;
  if (event.type === 'levelUp') {
    fx.particles.addBanner(at.x, at.y, `LEVEL ${event.level}`, accent);
    fx.particles.addText(at.x, at.y + 34, `+${event.bonus}  rows speed up`, prime);
    fx.sound.levelUp();
  } else if (event.type === 'newPrime') {
    fx.particles.addText(at.x, at.y + 70, `NEW PRIME ${event.prime}  +${event.bonus}`, prime);
    fx.sound.discover();
  } else if (event.type === 'milestone') {
    fx.particles.addText(at.x, at.y - 40, `COMBO x${event.combo}  +${event.bonus}`, accent);
    fx.sound.cheer();
  } else if (event.type === 'collection') {
    fx.particles.addBanner(at.x, at.y - 40, 'ALL PRIMES!', prime);
    fx.sound.levelUp();
  } else {
    fx.particles.addBanner(at.x, at.y, 'BOARD CLEAR', prime);
    fx.sound.cheer();
  }
}
