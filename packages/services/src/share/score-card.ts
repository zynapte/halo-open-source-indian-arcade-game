import type { BadgeCardData, InviteText, ScoreCardData, ShareService } from '@halo/game-sdk';
import { renderBadgeCard } from './badge-card';
import { canvasToBlob, deliverImage, deliverText, type ShareOutcome } from './deliver';

export function createShareService(): ShareService {
  return {
    async shareScore(card: ScoreCardData): Promise<ShareOutcome> {
      try {
        return await deliverImage(await renderScoreCard(card), {
          filename: `halo-${card.gameName}-${card.score}.png`,
          title: `Nukkad Arcade: ${card.gameName}`,
          text: `I scored ${card.score} in ${card.gameName} on Nukkad Arcade!`,
        });
      } catch {
        return 'failed';
      }
    },
    async shareText(invite: InviteText): Promise<ShareOutcome> {
      try {
        return await deliverText(invite);
      } catch {
        return 'failed';
      }
    },
    async shareBadge(card: BadgeCardData): Promise<ShareOutcome> {
      try {
        return await deliverImage(await renderBadgeCard(card), {
          filename: `halo-badge-${card.level}.png`,
          title: `Nukkad Arcade: ${card.title}`,
          text: `I earned the ${card.title} badge on Nukkad Arcade!`,
        });
      } catch {
        return 'failed';
      }
    },
  };
}

function paintBackground(ctx: CanvasRenderingContext2D, accent: string): void {
  ctx.fillStyle = '#0B0B12';
  ctx.fillRect(0, 0, 1080, 1350);
  const grad = ctx.createRadialGradient(540, 450, 50, 540, 450, 450);
  grad.addColorStop(0, accent + '66');
  grad.addColorStop(1, '#0B0B1200');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);
}

export async function renderScoreCard(card: ScoreCardData): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');
  paintBackground(ctx, card.accent);

  // Title / Game Name
  ctx.fillStyle = '#9A9AB0';
  ctx.font = '600 48px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(card.gameName.toUpperCase(), 540, 320);

  // Score
  ctx.fillStyle = '#F5F5FA';
  ctx.font = '700 180px "Space Grotesk", sans-serif';
  ctx.fillText(card.score.toLocaleString(), 540, 520);

  // Status badge
  if (card.isPersonalBest) {
    ctx.fillStyle = '#2EE59D';
    ctx.font = '700 36px Inter, sans-serif';
    ctx.fillText('NEW PERSONAL BEST', 540, 600);
  } else if (card.bestScore !== undefined) {
    ctx.fillStyle = '#9A9AB0';
    ctx.font = '500 36px Inter, sans-serif';
    ctx.fillText(`BEST: ${card.bestScore.toLocaleString()}`, 540, 600);
  }

  // Player info
  ctx.fillStyle = '#F5F5FA';
  ctx.font = '600 40px Inter, sans-serif';
  ctx.fillText(card.nickname, 540, 950);

  // Branding footer
  ctx.fillStyle = '#7C5CFF';
  ctx.font = '700 44px "Space Grotesk", sans-serif';
  ctx.fillText('NUKKAD ARCADE ARCADE', 540, 1220);

  return canvasToBlob(canvas);
}
