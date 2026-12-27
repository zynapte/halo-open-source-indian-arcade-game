/** `badge` is an icon key (see app BadgeIcon), never an emoji. */
export interface PlayerTier {
  name: string;
  color: string;
  badge: string;
}

export interface MasteryTier {
  level: number;
  title: string;
  badge: string;
  color: string;
}

export type ScoreThresholds = readonly [number, number, number, number, number];

export const MASTERY_TIERS: readonly MasteryTier[] = [
  { level: 1, title: 'Novice', badge: 'shield', color: '#9A9AB0' },
  { level: 2, title: 'Bronze', badge: 'medal', color: '#CD7F32' },
  { level: 3, title: 'Silver', badge: 'medal', color: '#C0C0C0' },
  { level: 4, title: 'Gold', badge: 'award', color: '#FFD700' },
  { level: 5, title: 'Diamond', badge: 'gem', color: '#00E5FF' },
];

export const GAME_THRESHOLDS: Record<string, ScoreThresholds> = {
  tetris: [0, 500, 2000, 5000, 12000],
  'math-tetris': [0, 400, 1500, 4000, 10000],
  '2048': [0, 1000, 3000, 8000, 20000],
  'color-switch-dash': [0, 300, 1000, 2500, 6000],
  'stack-rhythm': [0, 300, 800, 2000, 5000],
  'chain-reaction': [0, 500, 2000, 5000, 12000],
  'chain-battle': [0, 100, 250, 450, 700],
  'word-drop': [0, 100, 300, 800, 2000],
  'quick-min': [0, 1500, 5000, 12000, 25000],
  'prime-pop': [0, 2000, 8000, 18000, 45000],
  hangman: [0, 400, 1200, 3000, 7000],
  'letter-lock': [0, 300, 900, 2000, 4500],
  'book-cricket': [0, 30, 60, 100, 150],
  kancha: [0, 20, 50, 100, 200],
  'gilli-danda': [0, 20, 50, 100, 200],
  memory: [0, 600, 1800, 4000, 8000],
  snake: [0, 100, 300, 700, 1500],
  bounce: [0, 300, 800, 1800, 4000],
  oinkfall: [0, 60, 180, 420, 900],
  'nukkad-nawab': [0, 150, 450, 1000, 2200],
  'tijori-tycoon': [0, 60, 140, 240, 360],
  'brick-breaker': [0, 800, 2500, 6000, 15000],
  'sweet-swap': [0, 1500, 4000, 9000, 20000],
  sumfit: [0, 800, 2500, 6000, 14000],
  opsmith: [0, 800, 2500, 6000, 14000],
  crossmath: [0, 800, 2500, 6000, 14000],
  'prime-ninja': [0, 50, 150, 350, 800],
  kabaddi: [0, 100, 200, 350, 500],
  'snake-ladder': [0, 100, 200, 300, 400],
  'arrow-escape': [0, 600, 2500, 7000, 15000],
  carrom: [0, 150, 400, 800, 1500],
  'sum-shover': [0, 1500, 6000, 14000, 25000],
  'tic-tac-toe': [0, 300, 800, 2000, 5000],
  'water-sort': [0, 1200, 6500, 16000, 32000],
};

export const DEFAULT_THRESHOLDS: ScoreThresholds = [0, 10, 50, 150, 300];
export const PLAY_REQUIREMENTS: readonly number[] = [0, 3, 8, 15, 25];
