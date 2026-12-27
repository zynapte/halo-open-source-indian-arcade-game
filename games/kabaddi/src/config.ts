export const CONFIG = {
  /** Court size in abstract units (portrait); y grows downward, the midline is at `mid`. */
  width: 100,
  height: 150,
  mid: 75,
  start: { x: 50, y: 138 },
  raiderRadius: 3.2,
  defenderRadius: 3.6,
  squad: 7,
  /** Raids in a match; they alternate, starting with yours. */
  raids: 12,
  raiderSpeed: 34,
  /** CPU raider speed at its first raid, plus a bump per raid it has made. */
  cpuSpeed: 22,
  cpuSpeedPerRaid: 1.3,
  heldSpeedFactor: 0.45,
  /** The raider's hand reaches this far; any defender inside it is touched automatically. */
  reach: 8.5,
  touchCooldownMs: 450,
  /** Stagger after a touch: the raider is slowed and exposed while reaching out. */
  staggerMs: 260,
  staggerFactor: 0.25,
  holdSpeed: 14,
  chargeSpeed: 52,
  chargeMs: 800,
  recoverMs: 1200,
  returnSpeed: 15,
  /** Time a defender in formation must wait after recovering before he can charge again. */
  reactionMs: 350,
  alertRadius: 26,
  alertPerRaid: 1.2,
  gripRadius: 7.2,
  gripMs: 450,
  gripDecay: 1.7,
  /** Extra grip speed for each additional defender holding on. */
  chainBoost: 1.2,
  chantMs: 9000,
  allOutBonus: 2,
  /** With this many defenders or fewer on court a tackle is a super tackle (worth two). */
  superTackleAt: 3,
  betweenMs: 1900,
  stickRadius: 54,
  deadzone: 6,
  scores: { perPoint: 10, win: 40, draw: 15, perMargin: 5 },
  colors: {
    bg: '#0E1411',
    court: '#B9722F',
    line: '#F4E7C8',
    you: '#FF8A3D',
    cpu: '#4F8CFF',
    out: '#6B7280',
    text: '#FFF6E2',
    muted: '#D3B88A',
    good: '#34D399',
    bad: '#FF5470',
  },
};
