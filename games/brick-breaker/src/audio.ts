import type { AudioService, HapticKind, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';
import type { PowerupKind } from './logic/types';

export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  haptic(kind: HapticKind): void {
    this.kit.haptic(kind);
  }

  paddleHit(): void {
    this.kit.tone({ hz: 260, ms: 45, type: 'sine', volume: 0.22 });
    this.kit.haptic('tap');
  }

  brickHit(streak: number): void {
    const pitch = 330 + Math.min(streak, 10) * 40;
    this.kit.tone({ hz: pitch, ms: 50, type: 'triangle', volume: 0.24 });
    this.kit.haptic('selection');
  }

  brickDestroy(): void {
    this.kit.tone({ hz: 680, ms: 60, type: 'sine', volume: 0.2 });
    this.kit.haptic('selection');
  }

  metalHit(): void {
    this.kit.tone({ hz: 920, ms: 35, type: 'sawtooth', volume: 0.15 });
    this.kit.haptic('tap');
  }

  bombDetonate(): void {
    this.kit.tone({ hz: 85, ms: 260, type: 'sawtooth', volume: 0.38 });
    this.kit.haptic('heavy');
  }

  powerupSpawn(): void {
    this.kit.tone({ hz: 440, ms: 60, type: 'sine', volume: 0.15 });
  }

  powerupCollect(kind: PowerupKind): void {
    if (kind === 'life') {
      this.kit.melody([523, 659, 784, 1046], 50, { type: 'sine', volume: 0.3 });
    } else {
      this.kit.melody([440, 554, 659, 880], 40, { type: 'triangle', volume: 0.25 });
    }
    this.kit.haptic('success');
  }

  laserFire(): void {
    this.kit.tone({ hz: 760, ms: 35, type: 'sawtooth', volume: 0.14 });
    this.kit.haptic('tap');
  }

  shieldBounce(): void {
    this.kit.tone({ hz: 480, ms: 70, type: 'sine', volume: 0.2 });
    this.kit.haptic('tap');
  }

  ballLost(): void {
    this.kit.melody([320, 240, 180], 90, { type: 'sawtooth', volume: 0.28 });
    this.kit.haptic('warning');
  }

  levelClear(): void {
    this.kit.melody([523, 659, 784, 1046, 1318], 80, { type: 'sine', volume: 0.3 });
    this.kit.haptic('success');
  }

  gameOver(): void {
    this.kit.melody([392, 330, 262, 196], 110, { type: 'triangle', volume: 0.3 });
    this.kit.haptic('error');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
