import { CLASSIC_WORDS } from './words-classic';
import { EXTENDED_WORDS } from './words-extended';

/**
 * Offline word list: uppercase A-Z only, grouped by category.
 * Every word is globally unique across all categories and has at least 3 letters.
 */
export const WORDS: Record<string, readonly string[]> = {
  ...CLASSIC_WORDS,
  ...EXTENDED_WORDS,
};
