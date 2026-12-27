/**
 * iOS has no hardware back button and its web view history is unreliable, so the app keeps its own screen stack
 * there and reads the "swipe in from the screen edge" gesture itself.
 */
const EDGE_PX = 24;
const MIN_TRAVEL_PX = 70;

export interface Point {
  x: number;
  y: number;
}

/** iPadOS reports itself as a Mac, so a touch screen is what tells an iPad apart. */
export function isIos(agent: string, touchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(agent) || (agent.includes('Macintosh') && touchPoints > 1);
}

/** A mostly sideways swipe that starts at the leading edge (the right edge in right-to-left languages). */
export function isBackSwipe(from: Point, to: Point, width: number, rtl: boolean): boolean {
  const start = rtl ? width - from.x : from.x;
  const travel = rtl ? from.x - to.x : to.x - from.x;
  return start <= EDGE_PX && travel >= MIN_TRAVEL_PX && Math.abs(to.y - from.y) < travel;
}

export function listenForEdgeBack(onBack: () => void): void {
  let from: Point | null = null;
  const options = { capture: true, passive: true } as const;
  window.addEventListener(
    'touchstart',
    (e) => {
      const touch = e.touches.length === 1 ? e.touches[0] : undefined;
      from = touch ? { x: touch.clientX, y: touch.clientY } : null;
    },
    options,
  );
  window.addEventListener(
    'touchend',
    (e) => {
      const touch = e.changedTouches[0];
      const rtl = document.documentElement.dir === 'rtl';
      const to = touch ? { x: touch.clientX, y: touch.clientY } : null;
      if (from && to && isBackSwipe(from, to, window.innerWidth, rtl)) onBack();
      from = null;
    },
    options,
  );
}
