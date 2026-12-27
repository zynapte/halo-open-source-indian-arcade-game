import type { LivesMode } from '@halo/game-sdk';
import { dailySeed, isLivesMode, randomSeed } from '@halo/game-utils';

export const DAILY_MODE = 'daily';

/** Daily mode reuses one seed per local day; every other mode gets a fresh random seed. */
export function seedForMode(gameId: string, mode: string): string {
  return mode === DAILY_MODE ? dailySeed(gameId) : randomSeed();
}

/** Which mode and seed a run uses: a saved run wins, then a forced seed, then the mode's rule. */
export function pickRun(
  gameId: string,
  mode: string,
  saved: { mode: string; seed: string } | null,
  fixedSeed?: string,
): { mode: string; seed: string } {
  if (saved) return { mode: saved.mode, seed: saved.seed };
  return { mode, seed: fixedSeed ?? seedForMode(gameId, mode) };
}

const LIVES_SEP = '~';
const REVIVES = /~r(\d+)$/;

/**
 * The mode string saved with a run: Standard stays plain, other lives modes ride along as `mode~hardcore`, and
 * spent revives as a trailing `~r1`.
 */
export function packSavedMode(mode: string, livesMode: LivesMode, revives = 0): string {
  const base = livesMode === 'standard' ? mode : `${mode}${LIVES_SEP}${livesMode}`;
  return revives > 0 ? `${base}${LIVES_SEP}r${revives}` : base;
}

/** Split a saved mode string back into the game mode, the run's lives mode and the revives it has used. */
export function unpackSavedMode(saved: string): {
  mode: string;
  livesMode: LivesMode;
  revives: number;
} {
  const revives = Number(REVIVES.exec(saved)?.[1] ?? 0);
  const rest = saved.replace(REVIVES, '');
  const at = rest.lastIndexOf(LIVES_SEP);
  const tail = at < 0 ? '' : rest.slice(at + 1);
  if (isLivesMode(tail)) return { mode: rest.slice(0, at), livesMode: tail, revives };
  return { mode: rest, livesMode: 'standard', revives };
}
