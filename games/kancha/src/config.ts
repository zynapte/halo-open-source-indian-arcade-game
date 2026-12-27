export const CONFIG = {
  /** World size in abstract units; the view scales it to the screen. */
  width: 100,
  height: 140,
  ring: { x: 50, y: 50, radius: 25 },
  /** Highest the ring may sit, so the HUD never covers it. */
  minRingY: 36,
  shooterStart: { x: 50, y: 105 },
  marbleRadius: 3.1,
  stepMs: 1000 / 120,
  friction: 1.7,
  restitution: 0.94,
  wallRestitution: 0.7,
  stopSpeed: 1.6,
  maxSpeed: 170,
  maxPull: 32,
  minPull: 4,
  pullToSpeed: 5.4,
  maxRollMs: 9000,
  startTargets: 5,
  maxTargets: 12,
  shotsExtra: -1,
  pointsPerOut: 10,
  clearBonusPerShot: 25,
  colors: {
    bg: '#14100A',
    bgTop: '#2B1F10',
    dirt: '#3A2A17',
    ring: '#E8D9B0',
    text: '#FBF4E3',
    muted: '#B8A98A',
    gold: '#FFC857',
    bad: '#FF5470',
    good: '#34D399',
  },
  marbleHues: [200, 340, 140, 40, 280, 10],
};

/**
 * The playfield is always 100 units wide but grows taller on tall screens, so the whole screen is
 * used. `shooterY` follows the bottom edge. Set it with `fitArena` before drawing or shooting.
 */
export const arena = { height: CONFIG.height, shooterY: CONFIG.shooterStart.y };

const MAX_HEIGHT = 220;

/** Gap from the ring's lower edge to the shooter, and spare room below it for pulling back. */
const SHOOT_GAP = 30;
const PULL_ROOM = 32;

/**
 * Size the playfield for a screen `aspect` (height / width) tall, and place the ring and the
 * shooter as one group in the middle of it. The shooter always sits `SHOOT_GAP` below the ring,
 * so the shot is short on any screen.
 */
export function fitArena(aspect: number): void {
  const height = Math.max(CONFIG.height, Math.min(MAX_HEIGHT, Math.round(aspect * CONFIG.width)));
  const { radius } = CONFIG.ring;
  const group = radius * 2 + SHOOT_GAP + PULL_ROOM;
  const ringY = Math.max(CONFIG.minRingY, Math.round((height - group) / 2 + radius));
  arena.height = height;
  CONFIG.ring.y = ringY;
  arena.shooterY = ringY + radius + SHOOT_GAP;
}

/** Where the shooter waits, in world units. */
export const shooterHome = (): { x: number; y: number } => ({
  x: CONFIG.shooterStart.x,
  y: arena.shooterY,
});
