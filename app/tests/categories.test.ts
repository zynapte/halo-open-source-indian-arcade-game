import { describe, expect, it } from 'vitest';
import { CATEGORIES, toShelves } from '../src/launcher/categories';
import { registry } from '../src/registry';

describe('home screen shelves', () => {
  const [popular, ...categories] = toShelves(registry, 6);

  it('starts with the popular picks', () => {
    expect(popular?.category).toBe('popular');
    expect(popular?.games).toEqual(registry.slice(0, 6));
  });

  it('puts every registered game on exactly one category shelf, in order', () => {
    expect(categories.map((shelf) => shelf.category)).toEqual(CATEGORIES);
    expect(categories.flatMap((shelf) => shelf.games)).toHaveLength(registry.length);
    for (const shelf of categories) {
      expect(shelf.games).toEqual(
        registry.filter((item) => item.manifest.category === shelf.category),
      );
    }
  });
});
