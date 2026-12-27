export type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export interface PieceColor {
  fill: string;
  stroke: string;
  glow: string;
}

export const CONFIG = {
  cols: 10,
  visibleRows: 20,
  hiddenRows: 2,
  totalRows: 22,
  nextCount: 5,
  lockDelayMs: 500,
  maxLockResets: 15,
  dasMs: 150,
  arrMs: 40,
  softDropFactor: 20,
  minSoftDropMs: 16,
  flickDropVelocity: 0.7,
  linesPerLevel: 10,
  sprintTargetLines: 40,
  sprintBaseScore: 100_000,
  sprintMinScore: 1_000,
  sprintLossPerLine: 100,
  gravityIntervals: [800, 720, 630, 550, 470, 380, 300, 220, 150, 100, 80, 60, 40, 25, 15],
  scores: { softDropPerCell: 1, hardDropPerCell: 2, backToBack: 1.5, combo: 50 },
  colors: {
    bg: '#0D0E15',
    boardBg: '#121420',
    gridLine: 'rgba(255,255,255,0.045)',
    panelBg: '#181B29',
    border: '#2A2F45',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    accent: '#22D3EE',
    ghost: 'rgba(255,255,255,0.1)',
  },
  pieceColors: {
    I: { fill: '#B8502F', stroke: '#D9714C', glow: 'rgba(184,80,47,0.45)' },
    J: { fill: '#B83272', stroke: '#D95A96', glow: 'rgba(184,50,114,0.45)' },
    L: { fill: '#2C7FB0', stroke: '#52A3D1', glow: 'rgba(44,127,176,0.45)' },
    O: { fill: '#1B8A78', stroke: '#35B09C', glow: 'rgba(27,138,120,0.45)' },
    S: { fill: '#4B58C4', stroke: '#6F7CE0', glow: 'rgba(75,88,196,0.45)' },
    T: { fill: '#D08F0E', stroke: '#EFB43A', glow: 'rgba(208,143,14,0.45)' },
    Z: { fill: '#5E8C32', stroke: '#82B152', glow: 'rgba(94,140,50,0.45)' },
  } as Record<TetrominoType, PieceColor>,
};

export function getGravityMs(level: number): number {
  const index = Math.min(Math.max(1, level) - 1, CONFIG.gravityIntervals.length - 1);
  return CONFIG.gravityIntervals[index] ?? 800;
}

export function levelForLines(lines: number): number {
  return Math.floor(lines / CONFIG.linesPerLevel) + 1;
}
