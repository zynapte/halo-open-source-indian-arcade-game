import type { InputEvent, SwipeDirection } from '@halo/game-sdk';

export interface PointerSample {
  type: 'down' | 'move' | 'up' | 'cancel';
  x: number;
  y: number;
  t: number;
}

const TAP_MAX_MS = 250;
const TAP_MAX_MOVE = 10;
const SWIPE_MIN_DIST = 24;
const SWIPE_MAX_MS = 600;
const LONG_PRESS_MS = 500;

function dominantDirection(dx: number, dy: number): SwipeDirection {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export class GestureRecognizer {
  private startSample: PointerSample | null = null;
  private lastSample: PointerSample | null = null;
  private isDragging = false;
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;
  private longPressFired = false;

  constructor(private readonly emit: (event: InputEvent) => void) {}

  feed(sample: PointerSample): void {
    switch (sample.type) {
      case 'down':
        this.handleDown(sample);
        break;
      case 'move':
        this.handleMove(sample);
        break;
      case 'up':
        this.handleUp(sample);
        break;
      case 'cancel':
        this.reset();
        break;
    }
  }

  private handleDown(sample: PointerSample): void {
    this.startSample = sample;
    this.lastSample = sample;
    this.isDragging = false;
    this.longPressFired = false;

    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
    }

    this.longPressTimer = setTimeout(() => {
      if (this.startSample && !this.isDragging) {
        this.longPressFired = true;
        this.emit({ type: 'longPress', x: this.startSample.x, y: this.startSample.y });
      }
    }, LONG_PRESS_MS);
  }

  private handleMove(sample: PointerSample): void {
    if (!this.startSample || !this.lastSample) return;

    const totalDx = sample.x - this.startSample.x;
    const totalDy = sample.y - this.startSample.y;
    const totalDist = Math.hypot(totalDx, totalDy);

    if (totalDist > TAP_MAX_MOVE && this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }

    const stepDx = sample.x - this.lastSample.x;
    const stepDy = sample.y - this.lastSample.y;

    if (!this.isDragging && totalDist > TAP_MAX_MOVE) {
      this.isDragging = true;
      this.emit({ type: 'dragStart', x: sample.x, y: sample.y, dx: totalDx, dy: totalDy });
    } else if (this.isDragging) {
      this.emit({ type: 'dragMove', x: sample.x, y: sample.y, dx: stepDx, dy: stepDy });
    }

    this.lastSample = sample;
  }

  private handleUp(sample: PointerSample): void {
    this.cancelLongPress();
    const start = this.startSample;
    if (!start) return;
    const dx = sample.x - start.x;
    const dy = sample.y - start.y;
    if (this.isDragging) {
      this.emit({ type: 'dragEnd', x: sample.x, y: sample.y, dx, dy });
    }
    if (!this.longPressFired) {
      this.emitTapOrSwipe(sample, dx, dy, sample.t - start.t);
    }
    this.reset();
  }

  private emitTapOrSwipe(sample: PointerSample, dx: number, dy: number, duration: number): void {
    const dist = Math.hypot(dx, dy);
    if (duration <= TAP_MAX_MS && dist <= TAP_MAX_MOVE) {
      this.emit({ type: 'tap', x: sample.x, y: sample.y });
      return;
    }
    if (dist >= SWIPE_MIN_DIST && duration <= SWIPE_MAX_MS) {
      const direction = dominantDirection(dx, dy);
      this.emit({ type: 'swipe', direction, velocity: dist / duration, x: sample.x, y: sample.y });
    }
  }

  private cancelLongPress(): void {
    if (this.longPressTimer === null) return;
    clearTimeout(this.longPressTimer);
    this.longPressTimer = null;
  }

  private reset(): void {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
    this.startSample = null;
    this.lastSample = null;
    this.isDragging = false;
    this.longPressFired = false;
  }
}
