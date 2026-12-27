import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { COLORS } from '../config';
import { colorName, teamScore, type GameState, type Team } from '../logic/carrom-state';
import { coin, teamAccent } from './draw-cards';

type Ctx = CanvasRenderingContext2D;

const FONT = '"Space Grotesk", system-ui, sans-serif';

function dim(g: Ctx, rect: Rect, alpha: number): void {
  roundRect(g, rect, 24);
  g.fillStyle = `rgba(20,12,7,${alpha})`;
  g.fill();
}

function names(state: GameState, team: Team): string {
  return state.players
    .filter((p) => p.team === team)
    .map((p) => p.name)
    .join(' + ');
}

function introRow(g: Ctx, board: Rect, state: GameState, row: { team: Team; y: number }): void {
  const cx = board.x + board.w / 2;
  const left = cx - board.w * 0.2;
  coin(g, { x: cx - board.w * 0.3, y: row.y, r: 22 }, row.team);
  const who = { font: `800 17px ${FONT}`, color: COLORS.text, align: 'left' } as const;
  drawText(g, names(state, row.team), { x: left, y: row.y - 11 }, who);
  const what = { font: `700 13px ${FONT}`, color: teamAccent(row.team), align: 'left' } as const;
  drawText(g, `pockets ${colorName(row.team)} coins`, { x: left, y: row.y + 11 }, what);
}

/** "Who plays what", shown before the first shot: each team's coin colour and who covers it. */
export function drawIntro(g: Ctx, board: Rect, state: GameState): void {
  dim(g, board, 0.82);
  const cx = board.x + board.w / 2;
  const head = { font: `800 18px ${FONT}`, color: COLORS.gold };
  drawText(g, 'WHO COVERS WHAT', { x: cx, y: board.y + board.h * 0.2 }, head);
  const teams: Team[] = state.mode === 'solo' ? [1] : [1, 2];
  teams.forEach((team, i) => {
    const y = board.y + board.h * (state.mode === 'solo' ? 0.45 : 0.38 + i * 0.22);
    introRow(g, board, state, { team, y });
  });
  const hint = 'Queen: pocket it, then cover it';
  const muted = { font: `600 12px ${FONT}`, color: COLORS.muted };
  drawText(g, hint, { x: cx, y: board.y + board.h * 0.78 }, muted);
  drawText(
    g,
    'Tap to start',
    { x: cx, y: board.y + board.h * 0.88 },
    { font: `800 14px ${FONT}`, color: COLORS.text },
  );
}

/** A short message after a shot (foul, queen, extra turn), fading out. */
export function drawNotice(g: Ctx, board: Rect, text: string, alpha: number): void {
  if (!text || alpha <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, alpha * 2);
  g.font = `800 14px ${FONT}`;
  const w = Math.min(board.w - 24, g.measureText(text).width + 36);
  const rect = { x: board.x + (board.w - w) / 2, y: board.y + board.h / 2 - 20, w, h: 40 };
  roundRect(g, rect, 20);
  g.fillStyle = 'rgba(32,18,12,0.92)';
  g.fill();
  drawText(
    g,
    text,
    { x: board.x + board.w / 2, y: rect.y + 21 },
    { font: g.font, color: COLORS.gold },
  );
  g.restore();
}

export function drawResult(g: Ctx, board: Rect, state: GameState): void {
  dim(g, board, 0.78);
  const cx = board.x + board.w / 2;
  const team = state.winner ?? 1;
  coin(g, { x: cx, y: board.y + board.h * 0.3, r: 30 }, team);
  const title = state.mode === 'solo' ? 'BOARD CLEARED' : `${colorName(team)} WINS`;
  drawText(
    g,
    title,
    { x: cx, y: board.y + board.h * 0.5 },
    { font: `800 28px ${FONT}`, color: COLORS.gold },
  );
  const line = state.mode === 'solo' ? `${state.shots} shots` : names(state, team);
  drawText(
    g,
    line,
    { x: cx, y: board.y + board.h * 0.62 },
    { font: `700 15px ${FONT}`, color: COLORS.text },
  );
  const pts = state.mode === 'solo' ? '' : `${teamScore(state, 1)} - ${teamScore(state, 2)}`;
  drawText(
    g,
    pts,
    { x: cx, y: board.y + board.h * 0.72 },
    { font: `600 13px ${FONT}`, color: COLORS.muted },
  );
}
