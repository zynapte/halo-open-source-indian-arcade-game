import { CONFIG } from '../config';

export type Axis = 'x' | 'z';

export interface Block {
  x: number;
  z: number;
  y: number;
  w: number;
  d: number;
  colorLevel: number;
}

export interface SliceResult {
  perfect: boolean;
  placed: Block;
  debris: Block | null;
  debrisAxis: Axis;
  debrisDirection: -1 | 1;
  missed: boolean;
}

const position = (block: Block, axis: Axis): number => (axis === 'x' ? block.x : block.z);
const length = (block: Block, axis: Axis): number => (axis === 'x' ? block.w : block.d);

/** Copy of `base` with its centre and length set along one axis. */
function along(base: Block, axis: Axis, centre: number, size: number): Block {
  return axis === 'x' ? { ...base, x: centre, w: size } : { ...base, z: centre, d: size };
}

/** Calculate slicing when an active sliding block lands on the stack. */
export function sliceBlock(active: Block, top: Block, axis: Axis, canExpand = false): SliceResult {
  const delta = position(active, axis) - position(top, axis);
  const size = length(top, axis);
  const direction = delta >= 0 ? 1 : -1;
  const base: Block = { ...top, y: top.y + 1, colorLevel: active.colorLevel };

  if (Math.abs(delta) <= CONFIG.perfectTolerance) {
    const grown = Math.min(CONFIG.initialSize, size + (canExpand ? CONFIG.bonusExpansion : 0));
    const placed = along(base, axis, position(top, axis), grown);
    return {
      perfect: true,
      placed,
      debris: null,
      debrisAxis: axis,
      debrisDirection: direction,
      missed: false,
    };
  }

  const overlap = size - Math.abs(delta);
  if (overlap <= 0) {
    return {
      perfect: false,
      placed: active,
      debris: active,
      debrisAxis: axis,
      debrisDirection: direction,
      missed: true,
    };
  }
  const middle = (position(top, axis) + position(active, axis)) / 2;
  const edge = position(top, axis) + direction * (size / 2 + Math.abs(delta) / 2);
  return {
    perfect: false,
    placed: along(base, axis, middle, overlap),
    debris: along(base, axis, edge, Math.abs(delta)),
    debrisAxis: axis,
    debrisDirection: direction,
    missed: false,
  };
}
