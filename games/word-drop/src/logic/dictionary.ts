import { CONFIG } from '../config';

/** The word list is stored as sorted parts (assets/words-N.json, see scripts/split-words.py), each its own small chunk. */
const PART_COUNT = 8;
const loaders = Array.from(
  { length: PART_COUNT },
  (_, i) => () => import(`../../assets/words-${i}.json`) as Promise<{ default: string[] }>,
);

let words: string[] = [];
let wordSet = new Set<string>();
let loading: Promise<void> | null = null;

/** Fetch every part in parallel and build the lookup tables. Call (and wait for) this before the game starts. */
export function loadDictionary(): Promise<void> {
  loading ??= Promise.all(loaders.map((load) => load())).then((parts) => {
    // Parts are sorted and in order, so joining them keeps the whole list sorted for prefix search.
    words = parts.flatMap((part) => part.default);
    wordSet = new Set(words);
  });
  return loading;
}

/** Check if a string is a valid dictionary word (false until the dictionary is loaded). */
export function isWord(str: string): boolean {
  if (str.length < CONFIG.minWordLength || str.length > CONFIG.maxWordLength) {
    return false;
  }
  return wordSet.has(str.toUpperCase());
}

/** True when some dictionary word starts with `prefix` (binary search over the sorted word list). */
export function hasPrefix(prefix: string): boolean {
  const key = prefix.toUpperCase();
  let lo = 0;
  let hi = words.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((words[mid] ?? '') < key) lo = mid + 1;
    else hi = mid;
  }
  return (words[lo] ?? '').startsWith(key);
}

/** Get the total number of dictionary words loaded. */
export function getDictionarySize(): number {
  return wordSet.size;
}
