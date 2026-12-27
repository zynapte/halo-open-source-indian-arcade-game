import type { RunConfig } from '@halo/game-utils';

export const RUN: RunConfig = {
  maxStrikes: 3,
  blitzMs: 90_000,
  blitzSolveMs: 4000,
  blitzWrongMs: 3000,
  dailyPuzzles: 5,
  dailyWrongPenalty: 25,
  hintsStart: 2,
  hintsBlitz: 1,
  assistedShare: 0.5,
  basePoints: 100,
  perLevelPoints: 25,
  speedMax: 100,
  speedPerSecond: 5,
  streakStep: 0.1,
  streakCap: 2,
};

export const CONFIG = {
  solvedPauseMs: 900,
  overPauseMs: 900,
  colors: {
    bg: '#2A1B4D',
    ink: '#F4EEFF',
    muted: '#A996D8',
    box: '#F4EEFF',
    boxEdge: '#C9BCE6',
    boxInk: '#2A1B4D',
    blank: 'rgba(244,238,255,0.12)',
    blankEdge: '#9C86D6',
    tile: '#FFD166',
    tileEdge: '#D9A93A',
    tileInk: '#3B2A00',
    accent: '#FFD166',
    good: '#7DE3A3',
    hole: 'rgba(244,238,255,0.08)',
  },
} as const;
