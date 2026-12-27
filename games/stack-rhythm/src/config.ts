export const CONFIG = {
  initialSize: 180,
  blockHeight: 26,
  perfectTolerance: 5,
  bonusExpansion: 6,
  comboThreshold: 5,
  initialBpm: 96,
  rushBpm: 130,
  maxBpm: 190,
  bpmStep: 5,
  blocksPerBpmIncrease: 8,
  travelDistance: 140,
  scores: {
    basePerBlock: 10,
    perfectBonus: 25,
    comboMultiplier: 0.5,
  },
  colors: {
    bg: '#0B0B12',
    surface: '#14141F',
    surface2: '#1C1C2B',
    border: '#2A2A3D',
    accent: '#00E5A8',
    accent2: '#7C5CFF',
    danger: '#FF4D6D',
    text: '#F5F5FA',
    textMuted: '#9A9AB0',
  },
} as const;

/** Generate a harmonious HSL color for a given stack level. */
export function getBlockColor(
  level: number,
  baseHue = 160,
): { fill: string; left: string; right: string } {
  const hue = (baseHue + level * 7) % 360;
  return {
    fill: `hsl(${hue}, 75%, 62%)`,
    left: `hsl(${hue}, 70%, 46%)`,
    right: `hsl(${hue}, 72%, 36%)`,
  };
}
