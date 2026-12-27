import { CONFIG } from '../config';
import { fits, type Grid } from './board';
import type { Piece } from './pieces';
import type { EentfallSaved } from './types';

const num = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

function isPlayable(grid: Grid, piece: Piece): boolean {
  return grid.length === CONFIG.totalRows && fits(grid, piece);
}

/** Validate untrusted saved data and fill defaults; null when the run cannot be trusted. */
export function parseSaved(data: Partial<EentfallSaved> | null | undefined): EentfallSaved | null {
  if (!data?.grid || !data.piece || !isPlayable(data.grid, data.piece)) return null;
  const { grid, piece } = data;
  return {
    grid,
    piece,
    bag: data.bag ?? { queue: [], shuffles: 0 },
    hold: data.hold ?? null,
    canHold: data.canHold ?? true,
    backToBack: data.backToBack ?? false,
    mode: data.mode ?? 'marathon',
    startLevel: Math.max(1, num(data.startLevel, 1)),
    ...numbers(data),
  };
}

function numbers(
  data: Partial<EentfallSaved>,
): Pick<EentfallSaved, 'score' | 'lines' | 'combo' | 'elapsedMs' | 'pieces'> {
  return {
    score: num(data.score),
    lines: num(data.lines),
    combo: num(data.combo),
    elapsedMs: num(data.elapsedMs),
    pieces: num(data.pieces),
  };
}
