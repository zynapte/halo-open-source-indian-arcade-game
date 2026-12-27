import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

/** C major pentatonic: eating climbs the scale, so a long streak of food plays a tune. */
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51] as const;

export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  turn(): void {
    this.kit.tone({ hz: 520, ms: 22, type: 'sine', volume: 0.06 });
  }

  eat(eaten: number): void {
    const hz = SCALE[eaten % SCALE.length] ?? 523.25;
    this.kit.tone({ hz, ms: 110, type: 'sine', volume: 0.22 });
    this.kit.tone({ hz: hz * 2, ms: 70, type: 'triangle', volume: 0.07 }, 20);
    this.kit.haptic('selection');
  }

  bonusSpawn(): void {
    this.kit.melody([988, 1319], 70, { type: 'sine', volume: 0.14 });
  }

  bonus(): void {
    this.kit.melody([784, 988, 1319, 1568], 60, { type: 'sine', volume: 0.2 });
    this.kit.haptic('success');
  }

  die(): void {
    this.kit.melody([330, 262, 196, 147], 120, { type: 'sawtooth', volume: 0.16 });
    this.kit.haptic('error');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
