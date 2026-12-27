import { isAdjacent } from './board';

export interface TapOutcome {
  selected: number | null;
  /** Pair to swap, when the tap completed a move. */
  swap: [number, number] | null;
}

/** Two-tap swapping: first tap selects, tapping a neighbour swaps, anything else reselects. */
export function nextSelection(selected: number | null, cell: number): TapOutcome {
  if (selected === null) return { selected: cell, swap: null };
  if (cell === selected) return { selected: null, swap: null };
  if (isAdjacent(selected, cell)) return { selected: null, swap: [selected, cell] };
  return { selected: cell, swap: null };
}
