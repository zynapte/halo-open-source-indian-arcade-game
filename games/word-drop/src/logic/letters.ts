import { LETTER_FREQUENCIES, LETTER_POINTS } from '../config';

const WEIGHTED_LETTERS: string[] = [];
for (const [letter, weight] of Object.entries(LETTER_FREQUENCIES)) {
  for (let i = 0; i < weight; i++) {
    WEIGHTED_LETTERS.push(letter);
  }
}

/** Get points for a specific letter tile. */
export function getLetterPoints(letter: string): number {
  return LETTER_POINTS[letter.toUpperCase()] ?? 1;
}

/** Pick a random letter based on English frequency distribution. */
export function pickRandomLetter(rng: () => number): string {
  const idx = Math.floor(rng() * WEIGHTED_LETTERS.length);
  return WEIGHTED_LETTERS[idx] ?? 'E';
}

/** Letter queue manager for upcoming pieces. */
export class LetterQueue {
  private queue: string[] = [];

  constructor(
    private rng: () => number,
    initialSize = 3,
  ) {
    while (this.queue.length < initialSize) {
      this.queue.push(pickRandomLetter(this.rng));
    }
  }

  next(): string {
    const nextLetter = this.queue.shift() ?? pickRandomLetter(this.rng);
    this.queue.push(pickRandomLetter(this.rng));
    return nextLetter;
  }

  peek(): readonly string[] {
    return this.queue;
  }

  serialize(): string[] {
    return [...this.queue];
  }

  restore(saved: string[]): void {
    if (saved && saved.length > 0) {
      this.queue = [...saved];
    }
  }
}
