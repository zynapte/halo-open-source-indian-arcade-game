export const TAU = Math.PI * 2;

export interface Pt {
  x: number;
  y: number;
}

export interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  life: number;
  color: string;
  /** Spark (round) or shard (spinning triangle). */
  shard: boolean;
}

export interface Timed {
  age: number;
  max: number;
  color: string;
}

export interface Ring extends Timed, Pt {
  radius: number;
}

export interface Beam extends Timed {
  from: Pt;
  to: Pt;
  width: number;
}

export interface Bolt extends Timed {
  path: Pt[];
}

export interface Glint extends Timed, Pt {
  size: number;
}

export interface Popup extends Timed, Pt {
  text: string;
  size: number;
}
