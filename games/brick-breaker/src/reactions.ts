import type { Sfx } from './audio';
import { CONFIG } from './config';
import type { GameEvent } from './logic/types';
import type { ParticleSystem } from './view/particles';

export function handleGameEvent(e: GameEvent, sound: Sfx, particles: ParticleSystem): void {
  if (e.type === 'paddle_hit') {
    sound.paddleHit();
    particles.burst(e.x, e.y, CONFIG.colors.paddleAccent, { count: 6, speed: 80 });
  } else if (e.type === 'brick_hit') {
    sound.brickHit(e.streak);
    particles.burst(e.brick.x + e.brick.w / 2, e.brick.y + e.brick.h / 2, e.brick.color, {
      count: 4,
      speed: 60,
    });
  } else if (e.type === 'brick_broken') {
    sound.brickDestroy();
    particles.burst(e.brick.x + e.brick.w / 2, e.brick.y + e.brick.h / 2, e.brick.color, {
      count: 10,
      speed: 110,
    });
  } else if (e.type === 'bomb_detonated') {
    sound.bombDetonate();
    particles.ring(e.x, e.y, '#EF4444', e.radius);
    particles.burst(e.x, e.y, '#F97316', { count: 16, speed: 140 });
  } else {
    handleOtherGameEvent(e, sound, particles);
  }
}

function handleOtherGameEvent(e: GameEvent, sound: Sfx, particles: ParticleSystem): void {
  if (e.type === 'metal_hit') {
    sound.metalHit();
    particles.burst(e.x, e.y, '#CBD5E1', { count: 4, speed: 70 });
  } else if (e.type === 'powerup_collected') {
    sound.powerupCollect(e.kind);
  } else if (e.type === 'shield_bounce') {
    sound.shieldBounce();
    particles.ring(e.x, e.y, CONFIG.colors.shield, 30);
  } else if (e.type === 'ball_lost') {
    sound.ballLost();
  } else if (e.type === 'level_cleared') {
    sound.levelClear();
  } else if (e.type === 'game_over') {
    sound.gameOver();
  } else if (e.type === 'laser_fired') {
    sound.laserFire();
  } else if (e.type === 'powerup_spawned') {
    sound.powerupSpawn();
  }
}
