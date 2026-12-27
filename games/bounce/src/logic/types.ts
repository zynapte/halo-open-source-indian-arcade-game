export type PlatformKind = 'normal' | 'moving' | 'breakable' | 'spring';

export interface Platform {
  id: number;
  /** Centre x, top y (world units). */
  x: number;
  y: number;
  w: number;
  kind: PlatformKind;
  baseX: number;
  range: number;
  speed: number;
  phase: number;
  broken: boolean;
}

export interface Coin {
  id: number;
  x: number;
  y: number;
  taken: boolean;
}

export interface Hazard {
  id: number;
  x: number;
  y: number;
  baseX: number;
  range: number;
  speed: number;
  phase: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0..1 squash that decays after each landing. */
  squash: number;
}

export interface World {
  platforms: Platform[];
  coins: Coin[];
  hazards: Hazard[];
  /** Highest y generated so far, and the next chunk number. */
  topY: number;
  chunks: number;
  nextId: number;
}
