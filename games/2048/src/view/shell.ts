import type { GameContext } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { BoardView } from './board-view';
import { Hud, type HudHandlers } from './hud';
import { STYLES } from './styles';

export interface ShellParts {
  shell: HTMLElement;
  board: BoardView;
  hud: Hud;
}

/** Build the whole 2048 DOM (styles, header, controls, board, hint) inside the game root. */
export function buildShell(ctx: GameContext, modeName: string, handlers: HudHandlers): ShellParts {
  const { colors, accent, reducedMotion } = ctx.theme;
  const shell = document.createElement('div');
  shell.className = `g48${reducedMotion ? ' reduce' : ''}`;
  shell.style.cssText = [
    `--g-bg:${colors.bg}`,
    `--g-surface:${colors.surface}`,
    `--g-surface2:${colors.surface2}`,
    `--g-text:${colors.text}`,
    `--g-muted:${colors.textMuted}`,
    `--g-danger:${colors.danger}`,
    `--g-accent:${accent}`,
  ].join(';');
  const style = document.createElement('style');
  style.textContent = STYLES;
  const board = new BoardView(CONFIG.gridSize);
  const hud = new Hud(modeName, handlers);
  board.element.append(hud.overlay);
  const hint = document.createElement('div');
  hint.className = 'g48-hint';
  hint.textContent = 'Swipe to slide the tiles';
  shell.append(style, hud.header, hud.timerBar, board.element, hud.bar, hint);
  ctx.root.append(shell);
  return { shell, board, hud };
}
