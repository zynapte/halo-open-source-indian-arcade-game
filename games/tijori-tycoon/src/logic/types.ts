export interface Applicant {
  name: string;
  job: number;
  /** Thousands of rupees per month. */
  income: number;
  /** 300 to 900. */
  score: number;
  /** Existing debt payments as a share of income, 0 to 100. */
  debt: number;
  years: number;
  /** Loan asked, in thousands of rupees. */
  amount: number;
  purpose: number;
  fraud: boolean;
}

export interface Outcome {
  approved: boolean;
  defaulted: boolean;
  /** Change to the vault, in thousands. */
  delta: number;
  /** The right call on the odds, whatever luck did. */
  good: boolean;
  timeout: boolean;
}

export type Phase = 'decide' | 'result';

export interface GameState {
  mode: string;
  time: number;
  round: number;
  capital: number;
  points: number;
  score: number;
  correct: number;
  streak: number;
  bestStreak: number;
  applicant: Applicant;
  timeLeft: number;
  phase: Phase;
  outcome: Outcome | null;
  resultLeft: number;
  alive: boolean;
}

export type GameEvent =
  { type: 'decided'; outcome: Outcome } | { type: 'next' } | { type: 'over'; bankrupt: boolean };
