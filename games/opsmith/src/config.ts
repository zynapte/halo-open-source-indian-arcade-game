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
    bg: '#12302E',
    ink: '#F3EEE2',
    muted: '#86B2AB',
    box: '#F3EEE2',
    boxEdge: '#C7BFA9',
    boxInk: '#12302E',
    gap: 'rgba(243,238,226,0.10)',
    gapEdge: '#86B2AB',
    key: '#FF8A5B',
    keyEdge: '#D9643A',
    keyInk: '#2A1208',
    accent: '#FF8A5B',
    good: '#7DE3A3',
    hole: 'rgba(243,238,226,0.08)',
  },
} as const;
