import type { GameCategory } from '@halo/game-sdk';
import type { RegistryEntry } from '../registry';

export const CATEGORIES: readonly GameCategory[] = [
  'street',
  'puzzle',
  'maths',
  'word',
  'arcade',
  'versus',
];

/** A tab on the home screen: the popular picks first, then each category. */
export type ShelfId = 'popular' | GameCategory;

export interface Shelf {
  category: ShelfId;
  games: RegistryEntry[];
}

/**
 * The "popular" shelf (the first `popularCount` games) followed by one shelf per category that has games.
 * The order inside a shelf is the order given.
 */
export function toShelves(games: RegistryEntry[], popularCount: number): Shelf[] {
  const categories = CATEGORIES.map((category) => ({
    category,
    games: games.filter((item) => item.manifest.category === category),
  }));
  const popular: Shelf = { category: 'popular', games: games.slice(0, popularCount) };
  return [popular, ...categories].filter((shelf) => shelf.games.length > 0);
}
