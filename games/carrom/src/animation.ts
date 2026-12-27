import type { SoundKit } from '@halo/game-utils';
import { CONFIG } from './config';
import type { GameState } from './logic/carrom-state';
import type { HitEvent } from './logic/physics';

/** Move `angle` toward `target` along the shorter way, at most half a turn per `turnMs`. */
export function stepAngle(angle: number, target: number, dtMs: number, turnMs: number): number {
  const gap = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  const step = (dtMs / turnMs) * Math.PI;
  return angle + (Math.abs(gap) <= step ? gap : Math.sign(gap) * step);
}

/** Pieces that fell into a pocket shrink away over `CONFIG.sinkMs`. */
export function sinkPieces(state: GameState, dtMs: number): void {
  for (const p of [...state.pieces, state.striker]) {
    if (p.pocketed && p.sinkScale > 0)
      p.sinkScale = Math.max(0, p.sinkScale - dtMs / CONFIG.sinkMs);
  }
}

/** One click per frame, as loud as the hardest hit that frame. */
export function playHits(sound: SoundKit, hits: readonly HitEvent[]): void {
  if (hits.length === 0) return;
  const hit = Math.max(...hits.map((h) => h.strength));
  sound.tone({ hz: 520 + hit * 500, ms: 45, type: 'sine', volume: 0.12 + hit * 0.25 });
}
