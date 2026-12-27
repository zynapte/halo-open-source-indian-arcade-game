import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { COLORS } from '../config';
import { colorName, getPlayer, type GameState } from '../logic/carrom-state';
import { SLIDER_PAD } from './layout';

type Ctx = CanvasRenderingContext2D;

const FONT = '"Space Grotesk", system-ui, sans-serif';

/** One-line instruction: who shoots and which colour they must pocket. */
export function drawStatus(g: Ctx, rect: Rect, state: GameState): void {
  const p = getPlayer(state, state.activePlayer);
  const color = colorName(p.team);
  let text = `${p.name}: pocket ${color} coins`;

  if (state.queenPendingTeam === p.team) {
    text = `${p.name}: pocket a ${color} coin to cover the queen`;
  } else if (p.isAI) {
    text = `${p.name} is aiming`;
  } else if (state.mode === 'solo') {
    text = 'Pocket every coin in as few shots as you can';
  }

  drawText(
    g,
    text,
    { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 },
    {
      font: `700 14px ${FONT}`,
      color: COLORS.gold,
      align: 'center',
    },
  );
}

function drawKnobGrip(g: Ctx, x: number, y: number): void {
  g.fillStyle = '#5A381F';
  for (const dx of [-5, 0, 5]) {
    roundRect(g, { x: x + dx - 1, y: y - 8, w: 2.2, h: 16 }, 1);
    g.fill();
  }
}

function drawSliderKnob(g: Ctx, x: number, y: number, enabled: boolean): void {
  g.save();
  g.globalAlpha = enabled ? 1 : 0.45;
  const knob = g.createRadialGradient(x - 4, y - 5, 2, x, y, 20);
  knob.addColorStop(0, COLORS.knobLight);
  knob.addColorStop(0.7, COLORS.gold);
  knob.addColorStop(1, COLORS.knobDark);

  g.beginPath();
  g.arc(x, y, 19, 0, Math.PI * 2);
  g.fillStyle = knob;
  g.fill();

  g.lineWidth = 1.2;
  g.strokeStyle = '#FFE8B0';
  g.stroke();

  drawKnobGrip(g, x, y);
  g.restore();
}

/** Horizontal slider at the bottom: drag the golden knob to position the striker. */
export function drawSlider(g: Ctx, rect: Rect, ratio: number, enabled: boolean): void {
  roundRect(g, rect, rect.h / 2);
  g.fillStyle = COLORS.sliderTrack;
  g.fill();

  const x0 = rect.x + SLIDER_PAD;
  const x1 = rect.x + rect.w - SLIDER_PAD;
  const y = rect.y + rect.h / 2;

  g.beginPath();
  g.moveTo(x0, y);
  g.lineTo(x1, y);
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.stroke();

  const x = x0 + (x1 - x0) * ratio;
  drawSliderKnob(g, x, y, enabled);
}
