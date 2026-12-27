import type { SessionState, StatusTone } from './game-snapshot';
import type { GameMode } from './logic/types';

export interface HudViewModel {
  readonly title: string;
  readonly modeLabel: string;
  readonly roomNumber: number;
  readonly scoreText: string;
  readonly movesText: string;
  readonly lives: number;
  readonly maxLives: number;
  readonly showLives: boolean;
  readonly timerText: string | null;
  readonly timerUrgent: boolean;
  readonly statusText: string;
  readonly statusTone: StatusTone;
  readonly canUndo: boolean;
  readonly showGuides: boolean;
}

const MODE_LABELS: Readonly<Record<GameMode, string>> = {
  levels: 'CAMPAIGN',
  blitz: 'BLITZ',
  daily: 'DAILY',
};

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function buildHudViewModel(s: SessionState): HudViewModel {
  const timerText = s.mode === 'blitz' ? formatClock(s.blitzRemainingMs) : null;
  const remaining = s.board.arrows.length;
  const total = s.board.initialArrows.length || remaining;
  return {
    title: s.roomTitle,
    modeLabel: s.mode === 'levels' ? `LEVEL ${s.roomNumber}` : MODE_LABELS[s.mode],
    roomNumber: s.roomNumber,
    scoreText: `${s.score.toLocaleString()} pts`,
    movesText: `${remaining} / ${total}`,
    lives: s.board.lives,
    maxLives: s.board.maxLives,
    showLives: s.mode === 'levels',
    timerText,
    timerUrgent: s.mode === 'blitz' && s.blitzRemainingMs <= 20_000,
    statusText: s.statusText,
    statusTone: s.statusTone,
    canUndo: s.board.history.length > 0,
    showGuides: s.showGuides,
  };
}
