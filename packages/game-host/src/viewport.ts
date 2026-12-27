import type { Insets, Size, Unsubscribe } from '@halo/game-sdk';

const FALLBACK_WIDTH = 390;
const FALLBACK_HEIGHT = 844;

/** Tracks the size of a game's root element and notifies listeners on change. */
export class Viewport {
  private readonly listeners = new Set<(size: Size) => void>();
  private observer: ResizeObserver | null = null;

  constructor(private readonly root: HTMLElement) {}

  size = (): Size => {
    const rect = this.root.getBoundingClientRect();
    const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
    return { width: rect.width || FALLBACK_WIDTH, height: rect.height || FALLBACK_HEIGHT, dpr };
  };

  /** Device safe-area insets, read from CSS env() on iOS (and wherever the WebView reports them). */
  safeArea = (): Insets => {
    if (typeof document === 'undefined') return { top: 0, right: 0, bottom: 0, left: 0 };
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:0;height:0;' +
      'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const read = (value: string): number => Number.parseFloat(value) || 0;
    const insets = {
      top: read(style.paddingTop),
      right: read(style.paddingRight),
      bottom: read(style.paddingBottom),
      left: read(style.paddingLeft),
    };
    probe.remove();
    return insets;
  };

  onResize = (listener: (size: Size) => void): Unsubscribe => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  observe(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.observer = new ResizeObserver(() => {
      const size = this.size();
      this.listeners.forEach((listener) => listener(size));
    });
    this.observer.observe(this.root);
  }

  dispose(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.listeners.clear();
  }
}
