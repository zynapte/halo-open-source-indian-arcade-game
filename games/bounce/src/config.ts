export const CONFIG = {
  /** World width in units; the view scales it to the screen. Heights grow upward from 0. */
  width: 100,
  radius: 3.8,
  gravity: 170,
  bounce: 100,
  spring: 165,
  /** Fastest sideways speed, and how quickly the ball chases the finger. */
  maxVx: 115,
  follow: 12,
  stepMs: 1000 / 120,
  /** Height of one generated chunk. */
  chunk: 120,
  /** Vertical gap between platforms: easy at the bottom, wider higher up. Apex of a bounce is ~29. */
  gap: { min: 15, max: 25.5 },
  platformH: 2.8,
  coinRadius: 2.6,
  hazardRadius: 3.8,
  coinPoints: 10,
  /** Fraction of the screen height the ball may climb before the camera follows. */
  camLead: 0.45,
  fallMargin: 6,
  difficultyChunks: 12,
  colors: {
    normal: '#4ADE80',
    moving: '#38BDF8',
    breakable: '#C08A4B',
    spring: '#F43F5E',
    coin: '#FFC857',
    hazard: '#F43F5E',
    text: '#FFFFFF',
    muted: '#B8C4E0',
  },
} as const;
