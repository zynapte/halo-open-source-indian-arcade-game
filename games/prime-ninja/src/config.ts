export interface LevelInfo {
  level: number;
  name: string;
  sub: string;
  minTargets: number;
  maxTargets: number;
  throwVyMin: number;
  throwVyMax: number;
  gravity: number;
  waveIntervalMs: number;
  bombChance: number;
  specialChance: number;
}

export function getLevelTitle(level: number): { name: string; sub: string } {
  if (level === 1) return { name: 'Apprentice', sub: 'Single Digits (2–10)' };
  if (level === 2) return { name: 'Novice', sub: 'Teens (11–20)' };
  if (level === 3) return { name: 'Adept', sub: 'Twenties (21–30)' };
  if (level <= 10) return { name: 'Shinobi', sub: 'Hazard Bombs & Freeze Unlock' };
  if (level <= 25) return { name: 'Shadow Ninja', sub: 'Frenzy & Shield Powers' };
  if (level <= 50) return { name: 'Master Ninja', sub: 'Tricky Composite Multiples' };
  if (level <= 75) return { name: 'Grandmaster', sub: 'High Primes & Twin Hazards' };
  if (level < 100) return { name: 'Mythic Ninja', sub: 'Approaching Prime Divinity' };
  return { name: 'Prime God', sub: 'Maximum Mastery Achieved (Level 100+)' };
}

export function getLevelSettings(level: number): LevelInfo {
  const lvl = Math.max(1, level);
  const t = Math.min(1, (lvl - 1) / 99);
  const { name, sub } = getLevelTitle(lvl);

  const isLevel1 = lvl === 1;
  const isEarly = lvl <= 3;

  return {
    level: lvl,
    name,
    sub,
    minTargets: isLevel1 ? 1 : isEarly ? 1 : 2,
    maxTargets: isLevel1 ? 1 : lvl <= 2 ? 2 : lvl <= 25 ? 3 : 4,
    throwVyMin: Math.round(680 + t * 180),
    throwVyMax: Math.round(780 + t * 220),
    gravity: Math.round(740 + t * 200),
    waveIntervalMs: Math.round(Math.max(1300, 2200 - t * 850)),
    bombChance: isEarly ? 0 : Math.min(0.2, 0.05 + t * 0.15),
    specialChance: isEarly ? 0 : 0.14,
  };
}

export const CONFIG = {
  maxStrikes: 3,
  blitzDurationSec: 60,
  targetRadius: 42,
  throwVxRange: 180,
  spinMax: 2.8,
  goldenPrimeChance: 0.08,
  basePrimeScore: 10,
  goldenPrimeBonus: 50,
  blitzCompositePenalty: 25,
  bladeTrailDurationMs: 160,
  bladeMaxPoints: 32,
  freezeDurationMs: 3800,
  frenzyDurationMs: 4200,
  colors: {
    bg: '#0F111A',
    bgDark: '#090A10',
    gridLine: 'rgba(255, 255, 255, 0.035)',
    primeStart: '#00F0FF',
    primeEnd: '#0072FF',
    primeGlow: 'rgba(0, 240, 255, 0.45)',
    goldenStart: '#FFE066',
    goldenEnd: '#F59E0B',
    goldenGlow: 'rgba(255, 215, 0, 0.55)',
    compositeStart: '#FF416C',
    compositeEnd: '#8A2387',
    compositeGlow: 'rgba(255, 65, 108, 0.45)',
    bladeCore: '#FFFFFF',
    bladeGlow: '#00F0FF',
    strikeRed: '#EF4444',
    gold: '#FBBF24',
    text: '#FFFFFF',
    textMuted: '#94A3B8',
    bomb: '#1E293B',
    freeze: '#38BDF8',
    frenzy: '#F97316',
    shield: '#10B981',
  },
} as const;
