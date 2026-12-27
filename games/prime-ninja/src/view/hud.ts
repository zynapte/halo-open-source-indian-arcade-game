import { drawText, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { FloatingText, GameState, SplashParticle } from '../logic/types';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';

function drawScore(g: Ctx, top: number, state: GameState): void {
  drawText(
    g,
    String(state.score),
    { x: 24, y: top + 16 },
    { font: `800 36px ${FONT}`, color: '#FFFFFF', align: 'left', baseline: 'top' },
  );
  const sub = state.hasComebackBonus ? `LVL ${state.level} • 1.5× BOOST` : `LVL ${state.level}`;
  drawText(
    g,
    sub,
    { x: 25, y: top + 56 },
    {
      font: `700 11px ${FONT}`,
      color: state.hasComebackBonus ? '#FBBF24' : CONFIG.colors.textMuted,
      align: 'left',
      baseline: 'top',
    },
  );
}

function drawStrikes(g: Ctx, top: number, width: number, state: GameState): void {
  const startX = width - 24;
  const y = top + 26;
  for (let i = state.maxStrikes - 1; i >= 0; i -= 1) {
    const x = startX - (state.maxStrikes - 1 - i) * 28;
    g.save();
    if (i < state.strikes) {
      g.strokeStyle = CONFIG.colors.strikeRed;
      g.lineWidth = 3.5;
      g.shadowColor = CONFIG.colors.strikeRed;
      g.shadowBlur = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 9, y - 9);
      g.lineTo(x + 9, y + 9);
      g.moveTo(x + 9, y - 9);
      g.lineTo(x - 9, y + 9);
      g.stroke();
    } else {
      g.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }
  const label = state.shields > 0 ? `STRIKES • 🛡️×${state.shields}` : 'STRIKES';
  drawText(
    g,
    label,
    { x: width - 24, y: top + 56 },
    {
      font: `700 11px ${FONT}`,
      color: state.shields > 0 ? '#34D399' : CONFIG.colors.textMuted,
      align: 'right',
      baseline: 'top',
    },
  );
}

function drawTimer(g: Ctx, top: number, width: number, timeMs: number): void {
  const secsLeft = Math.ceil(timeMs / 1000);
  const color = secsLeft <= 10 ? CONFIG.colors.strikeRed : '#38BDF8';
  drawText(
    g,
    `${secsLeft}s`,
    { x: width - 24, y: top + 16 },
    { font: `800 34px ${FONT}`, color, align: 'right', baseline: 'top' },
  );
  drawText(
    g,
    'TIME LEFT',
    { x: width - 24, y: top + 56 },
    { font: `700 11px ${FONT}`, color: CONFIG.colors.textMuted, align: 'right', baseline: 'top' },
  );
}

function drawLevelBanner(g: Ctx, view: View, state: GameState): void {
  if (state.levelAnnounceMs <= 0) return;
  const progress = state.levelAnnounceMs / 2400;
  const alpha = Math.min(1, Math.sin(progress * Math.PI) * 1.6);
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, alpha));
  const cx = view.width / 2;
  const cy = view.height * 0.36;
  const bw = Math.min(view.width - 48, 290);

  g.fillStyle = 'rgba(15, 23, 42, 0.9)';
  g.strokeStyle = state.level >= 100 ? '#FBBF24' : '#00F0FF';
  g.lineWidth = 1.5;
  g.shadowColor = state.level >= 100 ? '#FBBF24' : '#00F0FF';
  g.shadowBlur = 18;
  g.beginPath();
  g.roundRect(cx - bw / 2, cy - 30, bw, 60, 16);
  g.fill();
  g.stroke();

  drawText(
    g,
    state.levelAnnounceTitle,
    { x: cx, y: cy - 7 },
    {
      font: `800 16px ${FONT}`,
      color: state.level >= 100 ? '#FDE047' : '#00F0FF',
      align: 'center',
      baseline: 'middle',
    },
  );
  drawText(
    g,
    state.levelAnnounceSub,
    { x: cx, y: cy + 13 },
    { font: `600 11px ${FONT}`, color: '#E2E8F0', align: 'center', baseline: 'middle' },
  );
  g.restore();
}

function drawActiveStatus(g: Ctx, width: number, top: number, state: GameState): void {
  if (state.freezeMs > 0) {
    drawText(
      g,
      '❄️ TIME FREEZE',
      { x: width / 2, y: top + 14 },
      { font: `800 13px ${FONT}`, color: '#38BDF8', align: 'center', baseline: 'middle' },
    );
  } else if (state.frenzyMs > 0) {
    drawText(
      g,
      '🔥 PRIME FRENZY',
      { x: width / 2, y: top + 14 },
      { font: `800 13px ${FONT}`, color: '#F97316', align: 'center', baseline: 'middle' },
    );
  }

  if (state.currentStrokePrimes >= 2) {
    const combo = state.currentStrokePrimes;
    const label = combo >= 4 ? `★ ${combo}× NINJA FRENZY! ★` : `${combo}× COMBO!`;
    drawText(
      g,
      label,
      { x: width / 2, y: top + 34 },
      {
        font: `800 22px ${FONT}`,
        color: combo >= 4 ? '#FDE047' : '#38BDF8',
        align: 'center',
        baseline: 'middle',
      },
    );
  }
}

export function drawHud(g: Ctx, view: View, state: GameState): void {
  const { top, width } = view;
  drawScore(g, top, state);

  if (state.mode !== 'blitz') {
    drawStrikes(g, top, width, state);
  } else {
    drawTimer(g, top, width, state.timeRemainingMs);
  }

  drawActiveStatus(g, width, top, state);
  drawLevelBanner(g, view, state);
}

export function drawParticles(g: Ctx, particles: readonly SplashParticle[]): void {
  for (const p of particles) {
    if (p.alpha <= 0.01) continue;
    g.save();
    g.globalAlpha = p.alpha;
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}

export function drawFloatingTexts(g: Ctx, texts: readonly FloatingText[]): void {
  for (const ft of texts) {
    if (ft.alpha <= 0.01) continue;
    g.save();
    g.globalAlpha = ft.alpha;
    g.translate(ft.x, ft.y);
    drawText(
      g,
      ft.text,
      { x: 0, y: 0 },
      { font: `800 16px ${FONT}`, color: ft.color, align: 'center', baseline: 'middle' },
    );
    g.restore();
  }
}
