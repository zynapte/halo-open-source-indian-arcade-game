import type { ShelfId } from './categories';

/** The home tab the player last picked. Kept while the app runs, so it survives a trip into a game. */
export const shelfChoice = $state<{ category: ShelfId }>({ category: 'popular' });
