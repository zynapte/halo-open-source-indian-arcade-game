export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type BoardSide = 'south' | 'north' | 'west' | 'east';

export interface AIProfile {
  name: string;
  /** Aim error in radians (uniform, +/-). */
  angleJitter: number;
  /** Power error as a fraction (uniform, +/-). */
  powerJitter: number;
  /** How many of the best shots the bot may choose between at random. */
  pickFrom: number;
  /** Extra appeal of the queen. */
  queenPriority: number;
  /** Thinking time before the bot flicks. */
  delayMs: number;
}

export const AI_CONFIGS: Record<AIDifficulty, AIProfile> = {
  easy: {
    name: 'Novice',
    angleJitter: 0.09,
    powerJitter: 0.25,
    pickFrom: 4,
    queenPriority: 10,
    delayMs: 1100,
  },
  medium: {
    name: 'Skilled',
    angleJitter: 0.03,
    powerJitter: 0.1,
    pickFrom: 2,
    queenPriority: 30,
    delayMs: 900,
  },
  hard: {
    name: 'Master',
    angleJitter: 0.006,
    powerJitter: 0.03,
    pickFrom: 1,
    queenPriority: 60,
    delayMs: 750,
  },
};

export const CONFIG = {
  /** Logical board size (square). */
  boardSize: 600,
  frameThickness: 42,
  pocketRadius: 25,
  pocketOffset: 56,
  carromRadius: 13,
  strikerRadius: 18,
  carromMass: 1,
  strikerMass: 2.8,
  /** Striker baselines, measured in the shooter's own view (shooter at the bottom). */
  baselineY: 486,
  baselineMinX: 135,
  baselineMaxX: 465,
  centerCircleRadius: 52,
  queenCircleRadius: 16,
  /** Physics, in board units and seconds. */
  friction: 1.5,
  slide: 90,
  restitution: 0.9,
  wallRestitution: 0.82,
  stopSpeed: 8,
  maxSpeed: 1500,
  /** Drag distance (board units) that gives full power, and the smallest drag that fires. */
  maxPull: 120,
  minPull: 10,
  piecesPerTeam: 9,
  queenValue: 3,
  sinkMs: 260,
};

/** Shared look: warm wood board on a dark mahogany tournament table. */
export const COLORS = {
  tableTop: '#20140D',
  tableBottom: '#140C08',
  gold: '#E5BF70',
  goldDeep: '#BA8E3E',
  text: '#F5EBDD',
  muted: '#A58B74',
  panel: '#2E1E16',
  panelActive: '#38251B',
  teamWhite: '#F6EEDB',
  teamBlack: '#A99BFF',
  good: '#4ADE9A',
  bad: '#FF5C7A',
  frameDark: '#190E08',
  frameMid: '#381D11',
  frameLight: '#542D1A',
  surface: '#EBD5A8',
  surfaceShade: '#DEBE8A',
  line: '#7A321E',
  lineRed: '#B83232',
  pocket: '#0A0507',
  whiteCoin: '#F7F2E6',
  whiteEdge: '#CBC2B0',
  blackCoin: '#26242B',
  blackEdge: '#141217',
  queen: '#C52834',
  striker: '#FAF7F0',
  strikerEdge: '#C52834',
  sliderTrack: '#26170E',
  knobLight: '#F3D894',
  knobDark: '#B88734',
};
