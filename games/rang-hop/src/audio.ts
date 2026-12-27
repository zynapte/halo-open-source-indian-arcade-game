import type { AudioService, HapticsService } from '@halo/game-sdk';

export class DashAudio {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  jump(): void {
    this.schedule(0, 480, 50, { type: 'sine', volume: 0.25 });
    this.haptics.play('selection');
  }

  star(): void {
    const tone = { type: 'sine' as const, volume: 0.4 };
    this.schedule(0, 659.25, 60, tone);
    this.schedule(50, 880, 80, tone);
    this.schedule(100, 1174.66, 120, tone);
    this.haptics.play('success');
  }

  colorSwitch(): void {
    const tone = { type: 'triangle' as const, volume: 0.35 };
    this.schedule(0, 523.25, 60, tone);
    this.schedule(40, 659.25, 60, tone);
    this.schedule(80, 783.99, 60, tone);
    this.schedule(120, 1046.5, 90, tone);
    this.haptics.play('tap');
  }

  shatter(): void {
    const tone = { type: 'sawtooth' as const, volume: 0.5 };
    this.schedule(0, 240, 90, tone);
    this.schedule(70, 160, 140, tone);
    this.schedule(140, 90, 200, tone);
    this.haptics.play('heavy');
  }

  dispose(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.length = 0;
  }

  private schedule(
    delayMs: number,
    freq: number,
    durationMs: number,
    opts: { type: 'sine' | 'triangle' | 'sawtooth'; volume: number },
  ): void {
    const t = window.setTimeout(() => {
      this.audio.playTone(freq, durationMs, opts);
    }, delayMs);
    this.timers.push(t);
  }
}
