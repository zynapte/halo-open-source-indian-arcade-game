import { drawText, type Rect } from '@halo/game-utils';
import { COLORS, CONFIG, type BoardSide } from '../config';
import { getPlayer, type GameState, type Team } from '../logic/carrom-state';
import { drawAvatarBox, drawGoldCoinsStack } from './draw-avatar';

type Ctx = CanvasRenderingContext2D;

const FONT = '"Space Grotesk", system-ui, sans-serif';

export const teamAccent = (team: Team): string =>
  team === 1 ? COLORS.teamWhite : COLORS.teamBlack;

export function coin(g: Ctx, at: { x: number; y: number; r: number }, team: Team): void {
  const white = team === 1;
  const fill = g.createRadialGradient(at.x - at.r * 0.3, at.y - at.r * 0.4, 1, at.x, at.y, at.r);
  fill.addColorStop(0, white ? '#FFFFFF' : '#4B4752');
  fill.addColorStop(0.6, white ? COLORS.whiteCoin : COLORS.blackCoin);
  fill.addColorStop(1, white ? COLORS.whiteEdge : COLORS.blackEdge);
  g.beginPath();
  g.arc(at.x, at.y, at.r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 1.4;
  g.strokeStyle = white ? COLORS.whiteEdge : '#000000';
  g.stroke();
  g.beginPath();
  g.arc(at.x, at.y, at.r * 0.6, 0, Math.PI * 2);
  g.strokeStyle = white ? 'rgba(90,80,60,0.45)' : 'rgba(255,255,255,0.18)';
  g.lineWidth = 1;
  g.stroke();
}

export function queenCoin(g: Ctx, at: { x: number; y: number; r: number }): void {
  const fill = g.createRadialGradient(at.x - at.r * 0.3, at.y - at.r * 0.4, 1, at.x, at.y, at.r);
  fill.addColorStop(0, '#FF6B7A');
  fill.addColorStop(0.5, COLORS.queen);
  fill.addColorStop(1, '#680A12');
  g.beginPath();
  g.arc(at.x, at.y, at.r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 1.4;
  g.strokeStyle = '#FFD479';
  g.stroke();
  g.beginPath();
  g.arc(at.x, at.y, at.r * 0.6, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(255,212,121,0.7)';
  g.lineWidth = 1;
  g.stroke();
}

interface PlayerPointsOpts {
  rem: number;
  team: Team;
  hasQueen: boolean;
  align: 'left' | 'right';
}

function drawPlayerPoints(g: Ctx, at: { x: number; y: number }, info: PlayerPointsOpts): void {
  const str = String(info.rem);
  drawText(
    g,
    str,
    { x: at.x, y: at.y + 5 },
    {
      font: `800 18px ${FONT}`,
      color: '#FFF',
      align: info.align,
    },
  );
  const w = g.measureText(str).width;
  const isLeft = info.align === 'left';
  const coinX = isLeft ? at.x + w + 14 : at.x - w - 14;
  coin(g, { x: coinX, y: at.y, r: 9.5 }, info.team);
  if (info.hasQueen) {
    queenCoin(g, { x: isLeft ? coinX + 22 : coinX - 22, y: at.y, r: 9.5 });
  }
}

function drawLeftHeader(g: Ctx, rect: Rect, state: GameState, activeTeam: Team): void {
  const p1 = state.players.find((p) => p.team === 1) ?? state.players[0]!;
  const avSize = 42;
  const leftAvX = rect.x + 8;
  const avY = rect.y + 6;

  drawAvatarBox(g, {
    at: { x: leftAvX, y: avY, size: avSize },
    active: activeTeam === 1,
    isLeft: true,
    level: 35,
  });
  const textX = leftAvX + avSize + 10;
  drawText(
    g,
    p1.name,
    { x: textX, y: rect.y + 17 },
    {
      font: `700 14px ${FONT}`,
      color: '#FFF',
      align: 'left',
    },
  );

  const rem = Math.max(0, CONFIG.piecesPerTeam - state.teamPocketed[1]);
  drawPlayerPoints(
    g,
    { x: textX, y: rect.y + 40 },
    {
      rem,
      team: 1,
      hasQueen: state.queenHolder === 1,
      align: 'left',
    },
  );
}

function drawSoloRight(g: Ctx, rect: Rect, state: GameState): void {
  const leftPieces = state.pieces.filter((p) => !p.pocketed).length;
  drawText(
    g,
    'LEFT',
    { x: rect.x + rect.w - 12, y: rect.y + 17 },
    {
      font: `700 13px ${FONT}`,
      color: COLORS.muted,
      align: 'right',
    },
  );
  drawText(
    g,
    String(leftPieces),
    { x: rect.x + rect.w - 12, y: rect.y + 45 },
    {
      font: `800 18px ${FONT}`,
      color: '#FFF',
      align: 'right',
    },
  );
}

function drawRightHeader(g: Ctx, rect: Rect, state: GameState, activeTeam: Team): void {
  const p2 = state.players.find((p) => p.team === 2) ?? state.players[1];
  if (state.mode === 'solo' || !p2) {
    drawSoloRight(g, rect, state);
    return;
  }

  const avSize = 42;
  const rightAvX = rect.x + rect.w - 8 - avSize;
  const avY = rect.y + 6;
  drawAvatarBox(g, {
    at: { x: rightAvX, y: avY, size: avSize },
    active: activeTeam === 2,
    isLeft: false,
    level: 33,
  });

  const textX = rightAvX - 10;
  drawText(
    g,
    p2.name,
    { x: textX, y: rect.y + 17 },
    {
      font: `700 14px ${FONT}`,
      color: '#FFF',
      align: 'right',
    },
  );

  const rem = Math.max(0, CONFIG.piecesPerTeam - state.teamPocketed[2]);
  drawPlayerPoints(
    g,
    { x: textX, y: rect.y + 40 },
    {
      rem,
      team: 2,
      hasQueen: state.queenHolder === 2,
      align: 'right',
    },
  );
}

export function drawTopPointSystem(
  g: Ctx,
  rect: Rect,
  state: GameState,
  _viewSide: BoardSide,
): void {
  const active = getPlayer(state, state.activePlayer);
  drawLeftHeader(g, rect, state, active.team);

  const cx = rect.x + rect.w / 2;
  drawGoldCoinsStack(g, cx, rect.y + 17);
  const centerText = state.queenPendingTeam
    ? 'COVER QUEEN'
    : state.mode === 'solo'
      ? `SHOTS ${state.shots}`
      : '400';
  drawText(
    g,
    centerText,
    { x: cx, y: rect.y + 44 },
    {
      font: `800 ${state.queenPendingTeam ? '12px' : '15px'} ${FONT}`,
      color: state.queenPendingTeam ? '#FFD479' : '#FFFFFF',
      align: 'center',
    },
  );

  drawRightHeader(g, rect, state, active.team);
}
