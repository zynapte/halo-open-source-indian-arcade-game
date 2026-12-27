export interface ShopItem {
  id: string;
  name: string;
  price: number;
  color: string;
  glyph: string;
}

/** Cheap things first: the early rush only asks for the first five. */
export const ITEMS: readonly ShopItem[] = [
  { id: 'toffee', name: 'Toffee', price: 2, color: '#FF8FB4', glyph: 'T' },
  { id: 'biscuit', name: 'Biscuit', price: 5, color: '#E0A23C', glyph: 'B' },
  { id: 'chips', name: 'Chips', price: 10, color: '#FFC83D', glyph: 'C' },
  { id: 'chai', name: 'Chai', price: 12, color: '#C98A5B', glyph: 'Ch' },
  { id: 'maggi', name: 'Maggi', price: 14, color: '#FF6B3D', glyph: 'M' },
  { id: 'soap', name: 'Soap', price: 18, color: '#5CC8FF', glyph: 'S' },
  { id: 'sugar', name: 'Sugar', price: 40, color: '#E8ECFF', glyph: 'Su' },
  { id: 'oil', name: 'Oil', price: 90, color: '#9BE564', glyph: 'O' },
];

/** Coins and notes the shopkeeper can hand back. */
export const DENOMS: readonly number[] = [1, 2, 5, 10, 20, 50, 100];
/** Notes a customer may pay with. */
export const NOTES: readonly number[] = [10, 20, 50, 100, 200];

export const CONFIG = {
  reputation: 3,
  /** Customers served per level. */
  perLevel: 4,
  gapMs: 700,
  patience: { base: 20000, perLevel: 1500, perItem: 1800, min: 9000 },
  wrongItemMs: 1200,
  wrongChangeMs: 2000,
  /** Items open up as the level grows: the first `cheap` always, the rest from `richFrom`. */
  cheap: 5,
  richFrom: 3,
  maxLines: 4,
  maxQty: 3,
  /** Chance the customer hands over a bigger note than needed. */
  bigNote: 0.35,
  maxTray: 400,
  tipMax: 10,
  exactBonus: 5,
  maxStep: 100,
  colors: {
    bg: '#141a4d',
    panel: '#1c2463',
    panel2: '#252e7a',
    text: '#FFFFFF',
    muted: '#B4BCFF',
    good: '#34D27B',
    bad: '#FF5577',
    gold: '#F6BD2F',
  },
} as const;
