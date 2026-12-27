export const COLORS = ['#FACC15', '#38BDF8', '#F43F5E', '#A855F7'] as const;

export const CONFIG = {
  worldWidth: 360,
  gravity: 0.38,
  jumpImpulse: -7.8,
  maxFallSpeed: 10,
  playerRadius: 8.5,
  obstacleSpacing: 240,
  ringRadius: 68,
  ringThickness: 14,
  doubleRingOuterRadius: 76,
  doubleRingInnerRadius: 54,
  doubleRingThickness: 11,
  crossArmLength: 64,
  crossArmThickness: 13,
  barWidth: 64,
  barHeight: 14,
  starRadius: 13,
  switcherRadius: 14,
  starScore: 100,
  climbScorePerPx: 0.5,
  deathBottomThreshold: 220,
} as const;
