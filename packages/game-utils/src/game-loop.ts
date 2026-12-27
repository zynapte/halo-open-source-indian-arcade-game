export interface GameLoopOptions {
  update: (dtMs: number) => void;
  render?: (alpha: number) => void;
  stepMs?: number;
  maxFrameMs?: number;
}

export interface GameLoop {
  start(): void;
  stop(): void;
  pause(): void;
  resume(): void;
  readonly running: boolean;
}

const DEFAULT_STEP_MS = 1000 / 60;
const DEFAULT_MAX_FRAME_MS = 100;

class FixedStepLoop implements GameLoop {
  private isRunning = false;
  private isPaused = false;
  private frameId: number | null = null;
  private lastTime: number | null = null;
  private accumulator = 0;
  private readonly stepMs: number;
  private readonly maxFrameMs: number;

  constructor(private readonly options: GameLoopOptions) {
    this.stepMs = options.stepMs ?? DEFAULT_STEP_MS;
    this.maxFrameMs = options.maxFrameMs ?? DEFAULT_MAX_FRAME_MS;
  }

  get running(): boolean {
    return this.isRunning && !this.isPaused;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.isPaused = false;
    this.resetClock();
    this.requestFrame();
  }

  stop(): void {
    this.isRunning = false;
    this.isPaused = false;
    this.cancelFrame();
    this.resetClock();
  }

  pause(): void {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    this.cancelFrame();
    this.lastTime = null;
  }

  resume(): void {
    if (!this.isRunning || !this.isPaused) return;
    this.isPaused = false;
    this.lastTime = null;
    this.requestFrame();
  }

  private readonly onFrame = (now: number): void => {
    if (!this.running) return;
    const delta = Math.min(now - (this.lastTime ?? now), this.maxFrameMs);
    this.lastTime = now;
    this.accumulator += delta;
    while (this.accumulator >= this.stepMs) {
      this.options.update(this.stepMs);
      this.accumulator -= this.stepMs;
    }
    this.options.render?.(this.accumulator / this.stepMs);
    this.requestFrame();
  };

  private requestFrame(): void {
    this.frameId = requestAnimationFrame(this.onFrame);
  }

  private cancelFrame(): void {
    if (this.frameId === null) return;
    cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  private resetClock(): void {
    this.lastTime = null;
    this.accumulator = 0;
  }
}

/** Fixed-timestep loop with delta clamping (a stalled tab never fast-forwards) and pause support. */
export function createGameLoop(options: GameLoopOptions): GameLoop {
  return new FixedStepLoop(options);
}
