import type { MoveOutcome } from '../logic/types';

/** What the board view needs to animate one move. */
export function frameFrom(outcome: MoveOutcome): {
  tiles: MoveOutcome['tiles'];
  absorbed: MoveOutcome['absorbed'];
  mergedIds: Set<number>;
  spawnedId: number | null;
} {
  return {
    tiles: outcome.tiles,
    absorbed: outcome.absorbed,
    mergedIds: new Set(outcome.merged.map((merge) => merge.id)),
    spawnedId: outcome.spawned?.id ?? null,
  };
}
