export const CONFIG = {
  cols: 16,
  minRows: 16,
  maxRows: 32,
  startLength: 3,
  foodPoints: 10,
  bonusPoints: 50,
  /** Every Nth food spawns a timed bonus. */
  bonusEvery: 5,
  bonusMs: 7000,
  /** Step time: starts slow and speeds up with every food, down to a floor. */
  startStepMs: 150,
  minStepMs: 68,
  speedUpPerFoodMs: 2.2,
  portalSpeedUp: 0.9,
  /** Moves that may be queued ahead, so quick double swipes (down then left) both count. */
  maxQueue: 2,
  colors: {
    bg: '#09061B',
    board: '#120D29',
    cellA: '#171136',
    cellB: '#1B1440',
    wall: '#7C5CFF',
    text: '#F8F3E6',
    muted: '#A79DC6',
    head: '#9CFFD8',
    tail: '#1FB885',
    food: '#FF5C7A',
    bonus: '#E7C46A',
  },
} as const;
