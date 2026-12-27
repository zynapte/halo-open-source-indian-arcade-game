import { easeOutCubic, lerp, motionReduced } from '@halo/game-utils';
import { easeOutBack } from './ease';
import { GAME_TIMINGS } from '../config';
import type { BoardState, Point } from '../logic/types';
import { drawBilly } from './billy-draw';
import { drawBoardGrid, drawMathBlock } from './board-draw';
import { drawBackdrop } from './backdrop';
import { drawBottomBar, drawTopHud, type TopHudInfo } from './hud';
import type { BoardLayout } from './layout';
import type { ParticleSystem } from './particles';

export interface AnimState {
  prevPlayer: Point;
  prevBlocks: Map<string, Point>;
  moveProgress: number;
  shakeTimer: number;
  chestBounceTimer: number;
  blinkTimer: number;
  time: number;
}

export interface RenderSceneInput {
  board: BoardState;
  layout: BoardLayout;
  anim: AnimState;
  particles: ParticleSystem;
  hudInfo?: TopHudInfo;
}

export function createAnimState(board: BoardState): AnimState {
  const prevBlocks = new Map<string, Point>();
  for (const b of board.blocks) prevBlocks.set(b.id, { x: b.x, y: b.y });
  return {
    prevPlayer: { ...board.player },
    prevBlocks,
    moveProgress: 1,
    shakeTimer: 0,
    chestBounceTimer: 0,
    blinkTimer: 0,
    time: 0,
  };
}

/** Starts a move tween from the positions captured before the step. */
export function startTween(
  anim: AnimState,
  from: { prevPlayer: Point; prevBlocks: Map<string, Point> },
): void {
  Object.assign(anim, from, { moveProgress: 0 });
}

export function updateAnimState(anim: AnimState, dtSec: number): void {
  if (anim.moveProgress < 1) {
    anim.moveProgress = Math.min(1, anim.moveProgress + dtSec / GAME_TIMINGS.moveDurationSec);
  }
  if (anim.shakeTimer > 0) anim.shakeTimer = Math.max(0, anim.shakeTimer - dtSec);
  if (anim.chestBounceTimer > 0) anim.chestBounceTimer = Math.max(0, anim.chestBounceTimer - dtSec);
  anim.blinkTimer = (anim.blinkTimer + dtSec) % GAME_TIMINGS.blinkIntervalSec;
  anim.time += dtSec;
}

function drawActors(
  ctx: CanvasRenderingContext2D,
  board: BoardState,
  scene: { layout: BoardLayout; anim: AnimState },
): void {
  const { layout, anim } = scene;
  const t = easeOutCubic(anim.moveProgress);
  const { boardX, boardY, tileSize } = layout;
  for (const blk of board.blocks) {
    const prev = anim.prevBlocks.get(blk.id) ?? { x: blk.x, y: blk.y };
    const px = boardX + lerp(prev.x, blk.x, t) * tileSize;
    const py = boardY + lerp(prev.y, blk.y, t) * tileSize;
    drawMathBlock(ctx, blk, { x: px, y: py, w: tileSize, h: tileSize });
  }
  const blinking = anim.blinkTimer > GAME_TIMINGS.blinkIntervalSec - GAME_TIMINGS.blinkDurationSec;
  drawBilly(ctx, {
    x: boardX + lerp(anim.prevPlayer.x, board.player.x, t) * tileSize,
    y: boardY + lerp(anim.prevPlayer.y, board.player.y, t) * tileSize,
    size: tileSize,
    facing: board.facing,
    blinking,
    step: anim.moveProgress,
    time: anim.time,
  });
}

export function renderGameScene(ctx: CanvasRenderingContext2D, scene: RenderSceneInput): void {
  const { board, layout, anim, particles, hudInfo } = scene;
  ctx.save();
  drawBackdrop(ctx, { w: layout.canvasWidth, h: layout.canvasHeight }, anim.time);

  if (anim.shakeTimer > 0 && !motionReduced()) {
    const mag = (anim.shakeTimer / GAME_TIMINGS.shakeDurationSec) * 6;
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  const bounceT =
    anim.chestBounceTimer > 0
      ? 1 + Math.sin((1 - anim.chestBounceTimer / GAME_TIMINGS.chestBounceSec) * Math.PI) * 0.22
      : 1;
  drawBoardGrid(ctx, board, layout, {
    chestBounce: anim.chestBounceTimer > 0 ? easeOutBack(1) * bounceT : 1,
    time: anim.time,
  });

  drawActors(ctx, board, { layout, anim });

  particles.render(ctx);
  if (hudInfo) {
    drawTopHud(ctx, layout.hudRect, hudInfo, anim.time);
    drawBottomBar(ctx, layout, hudInfo);
  }
  ctx.restore();
}
