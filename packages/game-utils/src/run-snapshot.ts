/** A run in progress, as a game hands it to the host to resume later. */
export interface SavedRun<S> {
  mode: string;
  seed: string;
  elapsedMs: number;
  state: S;
}

/** A detached, JSON-safe copy of the run, so later frames cannot change what was saved. */
export function packRun<S>(run: SavedRun<S>): SavedRun<S> {
  return JSON.parse(JSON.stringify(run)) as SavedRun<S>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `fresh` is the same field of a new run. A field that starts as null may later hold anything. */
function sameShape(value: unknown, fresh: unknown): boolean {
  if (fresh === null) return value !== undefined;
  if (Array.isArray(fresh)) return Array.isArray(value);
  if (typeof fresh === 'object') return isObject(value);
  if (typeof fresh === 'number') return Number.isFinite(value);
  return typeof value === typeof fresh;
}

/**
 * Reads a saved run back. Returns null unless every top-level field of a new run is present with the same
 * kind of value, so data from an older or broken save is dropped instead of crashing the game.
 */
export function unpackRun<S extends object>(
  saved: unknown,
  fresh: (mode: string, seed: string) => S,
): SavedRun<S> | null {
  if (!isObject(saved)) return null;
  const { mode, seed, elapsedMs, state } = saved;
  if (typeof mode !== 'string' || typeof seed !== 'string') return null;
  if (!Number.isFinite(elapsedMs) || !isObject(state)) return null;
  const template = Object.entries(fresh(mode, seed));
  if (!template.every(([key, value]) => sameShape(state[key], value))) return null;
  return packRun(saved as unknown as SavedRun<S>);
}
