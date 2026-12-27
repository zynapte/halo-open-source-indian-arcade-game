export interface RoomSpec {
  width: number;
  height: number;
  pillars: number;
  equations: number;
  /** Pushes to undo for each equation: the main difficulty measure. */
  pushes: number;
  ops: readonly string[];
  tier: string;
}

function opsFor(level: number): [string[], string] {
  if (level < 8) return [['+', '-'], 'Addition and Subtraction'];
  if (level < 14) return [['+', '-', '×'], 'Multiplication'];
  return [['+', '-', '×', '÷'], 'All Operations'];
}

/** Difficulty of a level. It stops growing around level 36, where a phone screen is full. */
export function roomSpec(level: number): RoomSpec {
  const [ops, tier] = opsFor(level);
  return {
    width: Math.min(10, 8 + Math.floor((level - 1) / 8)),
    height: Math.min(9, 7 + Math.floor(level / 6)),
    pillars: Math.min(6, Math.floor(level / 5)),
    equations: level < 6 ? 1 : level < 18 ? 2 : 3,
    pushes: Math.min(9, 3 + Math.floor((level - 1) / 4)),
    ops,
    tier,
  };
}
