import type { Rect } from '@halo/game-utils';
import { CONFIG } from './config';
import type { Vec } from './logic/frame';
import { speedForPull } from './logic/physics';
import type { Layout } from './view/layout';

/** The baseline slider with a margin around it, so a thumb does not have to be exact. */
export function sliderLane({ slider }: Layout): Rect {
  return { x: slider.x - 12, y: slider.y - 10, w: slider.w + 24, h: slider.h + 20 };
}

/** The striker's velocity for a released pull (opposite to it), or null when the pull is too short. */
export function shotFromPull(pull: Vec): Vec | null {
  const len = Math.hypot(pull.x, pull.y);
  if (len < CONFIG.minPull) return null;
  const speed = speedForPull(len);
  return { x: (-pull.x / len) * speed, y: (-pull.y / len) * speed };
}
