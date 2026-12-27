import type { Logger, ManagedAudio } from '@halo/game-sdk';

export interface WebAudioServiceOptions {
  getSfxVolume: () => number;
  getMusicVolume: () => number;
  logger: Logger;
}

export class WebAudioService implements ManagedAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private currentMusicSource: AudioBufferSourceNode | null = null;
  private currentMusicId: string | null = null;

  constructor(private readonly opts: WebAudioServiceOptions) {}

  private init(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.updateVolumes();
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.init();
    if (ctx.state === 'suspended') void ctx.resume();
  }

  updateVolumes(): void {
    if (!this.sfxGain || !this.musicGain) return;
    this.sfxGain.gain.value = this.opts.getSfxVolume();
    this.musicGain.gain.value = this.opts.getMusicVolume();
  }

  async load(id: string, url: string): Promise<void> {
    try {
      const ctx = this.init();
      const res = await fetch(url);
      const arrayBuffer = await res.arrayBuffer();
      const buffer = await ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(id, buffer);
    } catch (e) {
      this.opts.logger.warn(`Failed to load audio asset ${id} from ${url}`, e);
    }
  }

  play(id: string, opts?: { volume?: number; rate?: number }): void {
    try {
      const buffer = this.buffers.get(id);
      if (!buffer) return;
      const ctx = this.init();
      this.updateVolumes();

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (opts?.rate) source.playbackRate.value = opts.rate;

      if (opts?.volume !== undefined && opts.volume !== 1) {
        const gain = ctx.createGain();
        gain.gain.value = opts.volume;
        source.connect(gain);
        gain.connect(this.sfxGain!);
      } else {
        source.connect(this.sfxGain!);
      }

      source.start(0);
    } catch (e) {
      this.opts.logger.warn(`Error playing sound ${id}`, e);
    }
  }

  playTone(
    frequencyHz: number,
    durationMs: number,
    opts?: { type?: OscillatorType; volume?: number },
  ): void {
    try {
      const ctx = this.init();
      this.updateVolumes();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = opts?.type ?? 'sine';
      osc.frequency.setValueAtTime(frequencyHz, ctx.currentTime);

      const targetVol = opts?.volume ?? 0.3;
      const now = ctx.currentTime;
      const attackTime = 0.01;
      const durationSec = durationMs / 1000;

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(targetVol, now + attackTime);
      gain.gain.linearRampToValueAtTime(0, now + durationSec);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(now);
      osc.stop(now + durationSec);
    } catch (e) {
      this.opts.logger.warn('Error playing tone', e);
    }
  }

  music(id: string | null, opts?: { loop?: boolean; fadeMs?: number }): void {
    try {
      const ctx = this.init();
      this.updateVolumes();

      if (this.currentMusicSource) {
        try {
          this.currentMusicSource.stop();
        } catch {
          // ignore
        }
        this.currentMusicSource = null;
        this.currentMusicId = null;
      }

      if (!id) return;
      const buffer = this.buffers.get(id);
      if (!buffer) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = opts?.loop ?? true;

      source.connect(this.musicGain!);
      source.start(0);
      this.currentMusicSource = source;
      this.currentMusicId = id;
    } catch (e) {
      this.opts.logger.warn(`Error in music playback ${id}`, e);
    }
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  resumeContext(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  stopAll(): void {
    if (this.currentMusicSource) {
      try {
        this.currentMusicSource.stop();
      } catch {
        // ignore
      }
      this.currentMusicSource = null;
      this.currentMusicId = null;
    }
  }
}
