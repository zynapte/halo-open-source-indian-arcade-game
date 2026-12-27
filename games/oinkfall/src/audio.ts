import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

/** All sound and haptics for Oinkfall. */
export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  /** Higher multipliers ring a little higher. */
  coin(combo: number): void {
    this.kit.tone({ hz: 700 + combo * 90, ms: 70, type: 'sine', volume: 0.2 });
    this.kit.haptic('selection');
  }

  gold(): void {
    this.kit.melody([988, 1319, 1760], 60, { type: 'sine', volume: 0.22 });
    this.kit.haptic('tap');
  }

  miss(): void {
    this.kit.tone({ hz: 180, ms: 90, type: 'triangle', volume: 0.12 });
  }

  crack(): void {
    this.kit.tone({ hz: 120, ms: 160, type: 'sawtooth', volume: 0.24 });
    this.kit.haptic('heavy');
  }

  levelUp(): void {
    this.kit.melody([523, 659, 784, 1047], 80, { type: 'triangle', volume: 0.24 });
    this.kit.haptic('success');
  }

  over(): void {
    this.kit.melody([392, 330, 262, 196], 110, { type: 'triangle', volume: 0.25 });
    this.kit.haptic('error');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
