import { SoundKit } from '@halo/game-utils';
import type { AudioService, HapticsService } from '@halo/game-sdk';
import type { Player } from './logic/types';

export class TicTacToeAudio {
  private readonly sound: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.sound = new SoundKit(audio, haptics);
  }

  playMove(player: Player): void {
    if (player === 'X') {
      this.sound.tone({ hz: 659.25, ms: 90, type: 'triangle', volume: 0.35 });
      this.sound.tone({ hz: 880, ms: 110, type: 'sine', volume: 0.4 }, 35);
      this.sound.haptic('selection');
    } else {
      this.sound.tone({ hz: 440, ms: 95, type: 'triangle', volume: 0.35 });
      this.sound.tone({ hz: 587.33, ms: 120, type: 'sine', volume: 0.4 }, 35);
      this.sound.haptic('tap');
    }
  }

  win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    this.sound.melody(notes, 85, { type: 'sine', ms: 160, volume: 0.45 });
    this.sound.haptic('success');
  }

  draw(): void {
    this.sound.tone({ hz: 440, ms: 120, type: 'sine', volume: 0.3 });
    this.sound.tone({ hz: 392, ms: 160, type: 'triangle', volume: 0.35 }, 80);
    this.sound.haptic('warning');
  }

  loss(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    this.sound.melody(notes, 110, { type: 'sawtooth', ms: 150, volume: 0.35 });
    this.sound.haptic('warning');
  }

  tapButton(): void {
    this.sound.tone({ hz: 700, ms: 50, type: 'sine', volume: 0.25 });
    this.sound.haptic('tap');
  }

  dispose(): void {
    this.sound.dispose();
  }
}
