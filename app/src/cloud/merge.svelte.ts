import type { Choice, Progress } from './merge';

export interface MergeOffer {
  device: Progress;
  account: Progress;
}

let offer = $state<MergeOffer | null>(null);
let answer: ((choice: Choice | 'cancel') => void) | null = null;

/** The question shown after sign-in when this device and the account both have progress. */
export const appMerge = {
  get offer(): MergeOffer | null {
    return offer;
  },

  ask(next: MergeOffer): Promise<Choice | 'cancel'> {
    return new Promise((resolve) => {
      offer = next;
      answer = resolve;
    });
  },

  answer(choice: Choice | 'cancel'): void {
    offer = null;
    answer?.(choice);
    answer = null;
  },
};
