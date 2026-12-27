export interface Job {
  name: string;
  /** Monthly income range in thousands of rupees. */
  income: readonly [number, number];
}

export const JOBS: readonly Job[] = [
  { name: 'Teacher', income: [25, 45] },
  { name: 'Shopkeeper', income: [20, 70] },
  { name: 'Driver', income: [15, 30] },
  { name: 'Engineer', income: [50, 120] },
  { name: 'Farmer', income: [10, 40] },
  { name: 'Tailor', income: [12, 28] },
  { name: 'Doctor', income: [80, 200] },
  { name: 'Clerk', income: [18, 35] },
];

export const NAMES: readonly string[] = [
  'Asha Rao',
  'Vikram Singh',
  'Meera Nair',
  'Rohan Das',
  'Farah Khan',
  'Arjun Patel',
  'Lakshmi Iyer',
  'Imran Sheikh',
  'Pooja Verma',
  'Kabir Mehta',
  'Sunita Devi',
  'Dev Malhotra',
];

export const PURPOSES: readonly string[] = [
  'Home repair',
  'Shop stock',
  'Wedding',
  'Education',
  'Vehicle',
  'Medical bills',
];

export const CONFIG = {
  /** Vault at the start of the shift, in thousands of rupees. */
  capital: 10000,
  /** The most any one applicant can ask for, so no single loan can sink the vault. */
  maxAmount: 600,
  /** Vault change counts for this share in the score, next to the points for good calls. */
  profitShare: 0.1,
  /** Applicants per shift. */
  rounds: 24,
  /** Interest earned when a loan is repaid, and the share of the amount lost when it defaults. */
  rate: 0.18,
  loss: 0.6,
  decideMs: 14000,
  /** The shortest time given as the shift goes on. */
  minDecideMs: 8000,
  resultMs: 1700,
  goodPoints: 10,
  streakBonus: 2,
  maxStreakBonus: 5,
  /** Chance an applicant's papers do not match; it grows through the shift. */
  fraud: { base: 0.05, perRound: 0.004, max: 0.16 },
  maxStep: 100,
  colors: {
    bg: '#141a4d',
    panel: '#1c2463',
    panel2: '#252e7a',
    text: '#FFFFFF',
    muted: '#B4BCFF',
    good: '#34D27B',
    bad: '#FF5577',
    gold: '#F6BD2F',
  },
} as const;
