import { WORDS } from './words';

export interface WordEntry {
  word: string;
  category: string;
}

/** The unused letter found in the most candidate words. */
function bestGuess(pool: readonly string[], tried: ReadonlySet<string>): string {
  const counts = new Map<string, number>();
  for (const word of pool) {
    for (const c of new Set(word)) if (!tried.has(c)) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '';
}

const fits = (candidate: string, word: string, c: string): boolean =>
  [...candidate].every((x, i) => (word[i] === c ? x === c : x !== c));

/**
 * Wrong guesses a sensible player makes on a word, knowing its category and length.
 * Length alone misleads: long words are usually easier.
 */
export function solverMisses({ word, category }: WordEntry): number {
  let pool = (WORDS[category] ?? []).filter((w) => w.length === word.length);
  const tried = new Set<string>();
  let misses = 0;
  while ([...word].some((c) => !tried.has(c))) {
    const guess = bestGuess(pool, tried);
    if (!guess) break;
    tried.add(guess);
    if (!word.includes(guess)) misses += 1;
    pool = pool.filter((w) => fits(w, word, guess));
  }
  return misses;
}

const cache = new Map<string, number>();

function tierOf(entry: WordEntry): number {
  let tier = cache.get(entry.word);
  if (tier === undefined) {
    tier = Math.min(2, solverMisses(entry));
    cache.set(entry.word, tier);
  }
  return tier;
}

/** Rounds spent on each of the easier tiers before stepping up. */
const PER_TIER = 3;

/**
 * The word for an endless round: three the solver never misses, three it misses once, then
 * the hardest words, then the rest of the once-missed. That last stretch cycles, so a run
 * never drops back to easy words and only repeats after dozens of rounds.
 */
export function climb(order: readonly WordEntry[], round: number): WordEntry {
  const tiers: WordEntry[][] = [[], [], []];
  for (const entry of order) tiers[tierOf(entry)]!.push(entry);
  const [easy, fair, hard] = tiers as [WordEntry[], WordEntry[], WordEntry[]];
  const ramp = [...easy.slice(0, PER_TIER), ...fair.slice(0, PER_TIER)];
  const top = [...hard, ...fair.slice(PER_TIER)];
  return (ramp[round] ?? top[(round - ramp.length) % top.length]) as WordEntry;
}
