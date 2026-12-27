import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from './sound-kit';

/** Short, bright sounds for the puzzle games: a click for each tile, a rising run for a solve, a low note for a miss. */
export class PuzzleSfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  place(): void {
    this.kit.tone({ hz: 600, ms: 45, type: 'triangle', volume: 0.14 });
    this.kit.haptic('tap');
  }

  remove(): void {
    this.kit.tone({ hz: 420, ms: 40, type: 'triangle', volume: 0.1 });
  }

  select(): void {
    this.kit.tone({ hz: 760, ms: 30, type: 'sine', volume: 0.08 });
  }

  solved(streak: number): void {
    const base = 523.25 * 2 ** (Math.min(streak, 6) / 12);
    [1, 1.25, 1.5, 2].forEach((m, i) =>
      this.kit.tone({ hz: base * m, ms: 130, type: 'sine', volume: 0.2 }, i * 70),
    );
    this.kit.haptic('success');
  }

  wrong(): void {
    this.kit.tone({ hz: 220, ms: 130, type: 'triangle', volume: 0.16 });
    this.kit.tone({ hz: 165, ms: 170, type: 'triangle', volume: 0.14 }, 100);
    this.kit.haptic('warning');
  }

  hint(): void {
    this.kit.tone({ hz: 880, ms: 70, type: 'sine', volume: 0.12 });
    this.kit.tone({ hz: 1175, ms: 90, type: 'sine', volume: 0.1 }, 70);
  }

  over(): void {
    [392, 330, 262].forEach((hz, i) =>
      this.kit.tone({ hz, ms: 200, type: 'triangle', volume: 0.18 }, i * 140),
    );
    this.kit.haptic('error');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
