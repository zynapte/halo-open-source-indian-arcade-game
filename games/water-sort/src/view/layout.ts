import { inside, type Point, type Rect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';

export interface TubeLayout {
  readonly id: number;
  readonly bounds: Rect; // tube bounding box
  readonly mouth: Point; // center of tube opening
}

export interface BoardLayout {
  readonly tubes: TubeLayout[];
  readonly header: Rect;
  readonly footer: Rect;
  readonly tubeWidth: number;
  readonly tubeHeight: number;
}

/** Computes responsive 1-row or 2-row layout of test tubes within the view. */
export function computeBoardLayout(view: View, tubeCount: number): BoardLayout {
  const topPad = view.top + 16;
  const bottomPad = view.bottom - 16;
  const headerHeight = 60;
  const footerHeight = 64;

  const header: Rect = { x: 16, y: topPad, w: view.width - 32, h: headerHeight };
  const footer: Rect = { x: 16, y: bottomPad - footerHeight, w: view.width - 32, h: footerHeight };

  const playTop = topPad + headerHeight + 12;
  const playHeight = footer.y - playTop - 12;

  const rows = tubeCount <= 5 ? 1 : 2;
  const cols = rows === 1 ? tubeCount : Math.ceil(tubeCount / 2);

  // Scale tube size so it always comfortably fits width and height
  const maxW = Math.min(CONFIG.tubeWidth, Math.floor((view.width - 32 - (cols - 1) * 12) / cols));
  const maxH = Math.min(CONFIG.tubeHeight, Math.floor((playHeight - (rows - 1) * 24) / rows));
  const tubeWidth = Math.max(34, maxW);
  const tubeHeight = Math.max(120, Math.min(maxH, tubeWidth * 3.4));

  const gapX = Math.max(8, Math.floor((view.width - 32 - cols * tubeWidth) / (cols + 1)));
  const gapY = rows > 1 ? Math.max(16, Math.floor((playHeight - rows * tubeHeight) / 3)) : 0;

  const tubes: TubeLayout[] = [];
  for (let i = 0; i < tubeCount; i++) {
    const row = rows === 1 ? 0 : Math.floor(i / cols);
    const colInRow = rows === 1 ? i : i % cols;
    const itemsInThisRow = rows === 1 ? tubeCount : row === 0 ? cols : tubeCount - cols;

    const rowTotalWidth = itemsInThisRow * tubeWidth + (itemsInThisRow - 1) * gapX;
    const rowStartX = Math.floor((view.width - rowTotalWidth) / 2);

    const x = rowStartX + colInRow * (tubeWidth + gapX);
    const y =
      rows === 1
        ? playTop + Math.floor((playHeight - tubeHeight) / 2)
        : playTop + gapY + row * (tubeHeight + gapY);

    tubes.push({
      id: i,
      bounds: { x, y, w: tubeWidth, h: tubeHeight },
      mouth: { x: x + tubeWidth / 2, y },
    });
  }

  return { tubes, header, footer, tubeWidth, tubeHeight };
}

export function hitTestTube(tubes: readonly TubeLayout[], point: Point): TubeLayout | null {
  for (const tube of tubes) {
    // slightly expanded tap padding
    const hitArea: Rect = {
      x: tube.bounds.x - 6,
      y: tube.bounds.y - CONFIG.liftHeight - 6,
      w: tube.bounds.w + 12,
      h: tube.bounds.h + CONFIG.liftHeight + 12,
    };
    if (inside(hitArea, point)) return tube;
  }
  return null;
}
