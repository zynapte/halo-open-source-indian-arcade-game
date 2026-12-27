import { CONFIG } from '../config';
import type { Grid } from './board';
import { isWord } from './dictionary';

export interface CellCoord {
  col: number;
  row: number;
  id: string;
}

export interface WordMatch {
  word: string;
  direction: 'horizontal' | 'vertical';
  cells: CellCoord[];
  score: number;
}

/** Calculate the base score for a formed word. */
export function calculateWordScore(word: string, cellPoints: number[], combo = 1): number {
  const sumPoints = cellPoints.reduce((acc, p) => acc + p, 0);
  const lengthBonus = word.length - (CONFIG.minWordLength - 1);
  const baseScore = sumPoints * lengthBonus * CONFIG.scores.baseMultiplier;
  const comboMultiplier = 1 + (combo - 1) * CONFIG.scores.comboMultiplier;
  return Math.round(baseScore * comboMultiplier);
}

/** Scan a single horizontal row for valid words. */
function scanRow(grid: Grid, row: number, combo: number): WordMatch[] {
  const matches: WordMatch[] = [];
  const cols = CONFIG.cols;

  for (let startCol = 0; startCol < cols; startCol++) {
    let longestMatch: WordMatch | null = null;
    let wordStr = '';
    const cells: CellCoord[] = [];
    const points: number[] = [];

    for (let col = startCol; col < cols; col++) {
      const cell = grid[row]?.[col];
      if (!cell) break;
      wordStr += cell.letter;
      cells.push({ col, row, id: cell.id });
      points.push(cell.points);

      if (wordStr.length >= CONFIG.minWordLength && isWord(wordStr)) {
        longestMatch = {
          word: wordStr,
          direction: 'horizontal',
          cells: [...cells],
          score: calculateWordScore(wordStr, [...points], combo),
        };
      }
    }

    if (longestMatch) {
      matches.push(longestMatch);
      startCol += longestMatch.word.length - 1; // Advance past matched word
    }
  }

  return matches;
}

/** Scan a single vertical column for valid words. */
function scanColumn(grid: Grid, col: number, combo: number): WordMatch[] {
  const matches: WordMatch[] = [];
  const rows = CONFIG.rows;

  for (let startRow = 0; startRow < rows; startRow++) {
    let longestMatch: WordMatch | null = null;
    let wordStr = '';
    const cells: CellCoord[] = [];
    const points: number[] = [];

    for (let row = startRow; row < rows; row++) {
      const cell = grid[row]?.[col];
      if (!cell) break;
      wordStr += cell.letter;
      cells.push({ col, row, id: cell.id });
      points.push(cell.points);

      if (wordStr.length >= CONFIG.minWordLength && isWord(wordStr)) {
        longestMatch = {
          word: wordStr,
          direction: 'vertical',
          cells: [...cells],
          score: calculateWordScore(wordStr, [...points], combo),
        };
      }
    }

    if (longestMatch) {
      matches.push(longestMatch);
      startRow += longestMatch.word.length - 1; // Advance past matched word
    }
  }

  return matches;
}

/** Find all valid horizontal and vertical words on the current board. */
export function findWords(grid: Grid, combo = 1): WordMatch[] {
  const matches: WordMatch[] = [];

  for (let r = 0; r < CONFIG.rows; r++) {
    matches.push(...scanRow(grid, r, combo));
  }

  for (let c = 0; c < CONFIG.cols; c++) {
    matches.push(...scanColumn(grid, c, combo));
  }

  return matches;
}
