import { CONFIG } from '../config';
import { getDropRow, type Grid } from './board';
import { findWords } from './detector';
import { hasPrefix } from './dictionary';
import { getLetterPoints } from './letters';

export interface Hint {
  /** The column to drop the letter in. */
  col: number;
  /** The row it would land on. */
  row: number;
  /** Points a word would score right away (0 when the move only builds toward a word). */
  score: number;
  /** The word it completes, or null. */
  word: string | null;
}

/** The letters in a straight run from (col, row) in direction (dc, dr), up to the first gap. */
function run(
  grid: Grid,
  from: { col: number; row: number },
  step: { dc: number; dr: number },
): string {
  let text = '';
  let col = from.col + step.dc;
  let row = from.row + step.dr;
  while (col >= 0 && col < CONFIG.cols && row >= 0 && row < CONFIG.rows && grid[row]?.[col]) {
    text += grid[row]?.[col]?.letter ?? '';
    col += step.dc;
    row += step.dr;
  }
  return text;
}

const reverse = (text: string): string => [...text].reverse().join('');
const weight = (text: string): number =>
  text.length >= 2 && hasPrefix(text) ? text.length * text.length : 0;

/** How far a drop in `col` builds toward words, by looking at the runs of letters it extends. */
function buildScore(grid: Grid, at: { col: number; row: number }, letter: string): number {
  const left = reverse(run(grid, at, { dc: -1, dr: 0 }));
  const across = left + letter + run(grid, at, { dc: 1, dr: 0 });
  const down = letter + run(grid, at, { dc: 0, dr: 1 });
  return weight(across) + weight(down);
}

/** The score of the words a drop would clear (the longest match is its word). */
function clearScore(
  grid: Grid,
  col: number,
  row: number,
  letter: string,
): { score: number; word: string | null } {
  const trial = grid.map((line) => [...line]);
  const line = trial[row];
  if (!line) return { score: 0, word: null };
  line[col] = { id: 'hint', letter, points: getLetterPoints(letter) };
  const matches = findWords(trial, 1).filter((m) =>
    m.cells.some((c) => c.col === col && c.row === row),
  );
  const best = matches.reduce<(typeof matches)[number] | null>(
    (top, m) => (!top || m.word.length > top.word.length ? m : top),
    null,
  );
  return { score: matches.reduce((sum, m) => sum + m.score, 0), word: best?.word ?? null };
}

/**
 * The best column for `letter`: a drop that completes a word wins (most points first); otherwise the drop that
 * best builds toward one; otherwise the lowest spot, which keeps the stack down.
 */
export function bestMove(grid: Grid, letter: string): Hint | null {
  let best: { hint: Hint; rank: number } | null = null;
  for (let col = 0; col < CONFIG.cols; col += 1) {
    const row = getDropRow(grid, col);
    if (row < 0) continue;
    const { score, word } = clearScore(grid, col, row, letter);
    const build = score > 0 ? 0 : buildScore(grid, { col, row }, letter);
    const rank = score * 1000 + build * 10 + row;
    if (!best || rank > best.rank) best = { hint: { col, row, score, word }, rank };
  }
  return best?.hint ?? null;
}
