/**
 * Turns phone motion into a "shake power" from 0 to 1, for games that reward shaking the device.
 * Feed it accelerometer samples (or call `nudge` on desktop); read `power` and `takeRelease()`.
 */

const THRESHOLD = 6; // m/s^2 change between samples that counts as shaking
const SCALE = 30; // change that counts as a full-strength sample
const FILL_PER_SEC = 1.8; // power gained per second of full-strength shaking
const DECAY_PER_SEC = 0.9; // power lost per second once the shaking stops
const QUIET_MS = 350; // stillness that means "the shake is over"
const MIN_RELEASE = 0.12; // weakest shake that counts as an attempt
const SECOND = 1000;

interface MotionPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export class ShakeMeter {
  private level = 0;
  private peak = 0;
  private quietMs = QUIET_MS;
  private last: [number, number, number] | null = null;
  private off: (() => void) | null = null;

  /** Current power, 0..1: rises while shaking and fades when still. */
  get power(): number {
    return this.level;
  }

  /** True while the device was moved a moment ago. */
  get active(): boolean {
    return this.quietMs < QUIET_MS;
  }

  /** One accelerometer sample (including gravity) and the time since the previous one. */
  feed(x: number, y: number, z: number, dtMs: number): void {
    const prev = this.last;
    this.last = [x, y, z];
    if (!prev) return;
    const delta = Math.hypot(x - prev[0], y - prev[1], z - prev[2]);
    if (delta > THRESHOLD)
      this.nudge(Math.min(1, (delta - THRESHOLD) / SCALE) * FILL_PER_SEC * (dtMs / SECOND));
  }

  /** Add power directly: used for keyboard testing and by `feed`. */
  nudge(amount: number): void {
    this.level = Math.min(1, this.level + amount);
    this.peak = Math.max(this.peak, this.level);
    this.quietMs = 0;
  }

  update(dtMs: number): void {
    this.quietMs += dtMs;
    if (this.quietMs > 120) this.level = Math.max(0, this.level - (DECAY_PER_SEC * dtMs) / SECOND);
  }

  /** When a shake has finished, returns its peak power once (and resets); otherwise null. */
  takeRelease(): number | null {
    if (this.quietMs < QUIET_MS || this.peak < MIN_RELEASE) return null;
    const peak = this.peak;
    this.reset();
    return peak;
  }

  reset(): void {
    this.level = 0;
    this.peak = 0;
  }

  /** Ask for sensor access (iOS needs a tap) and start listening. Resolves false if unavailable. */
  async attach(): Promise<boolean> {
    if (this.off || typeof window === 'undefined' || !('DeviceMotionEvent' in window))
      return !!this.off;
    const ctor = window.DeviceMotionEvent as unknown as MotionPermission;
    if (ctor.requestPermission && !(await this.allowed(ctor.requestPermission))) return false;
    const onMotion = (e: DeviceMotionEvent): void => {
      const a = e.accelerationIncludingGravity;
      if (a) this.feed(a.x ?? 0, a.y ?? 0, a.z ?? 0, e.interval || 16);
    };
    window.addEventListener('devicemotion', onMotion);
    this.off = () => window.removeEventListener('devicemotion', onMotion);
    return true;
  }

  /** iOS only answers permission requests made from a tap; a refusal or failure just means no sensor. */
  private async allowed(ask: () => Promise<'granted' | 'denied'>): Promise<boolean> {
    try {
      return (await ask()) === 'granted';
    } catch {
      return false;
    }
  }

  detach(): void {
    this.off?.();
    this.off = null;
    this.last = null;
  }
}
