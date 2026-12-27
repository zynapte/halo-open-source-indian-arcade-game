/** Modes where the players share one device: anyone can play both sides, so these runs pay nothing. */
export const isSharedDeviceMode = (mode: string): boolean => /^(pass|party)\d/.test(mode);

const WIN_BONUS_BY_AI = { easy: 0.5, medium: 1, hard: 2 } as const;

/** A win against a stronger computer is worth more. Medium is the reference. */
export const aiWinBonus = (bonus: number, level: keyof typeof WIN_BONUS_BY_AI): number =>
  Math.round(bonus * WIN_BONUS_BY_AI[level]);
