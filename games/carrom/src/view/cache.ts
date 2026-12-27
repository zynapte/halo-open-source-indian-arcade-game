type Ctx = CanvasRenderingContext2D;

/** Canvas pixels per drawing unit in the current transform (device pixel ratio times board scale). */
export function pixelScale(g: Ctx): number {
  const t = g.getTransform();
  return Math.hypot(t.a, t.b);
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return canvas;
}

/** Keeps one pre-rendered picture per key, so shadows and gradients are painted once instead of every frame. */
export class SpriteCache {
  private readonly items = new Map<string, HTMLCanvasElement>();

  get(key: string, size: { w: number; h: number }, paint: (g: Ctx) => void): HTMLCanvasElement {
    let sprite = this.items.get(key);
    if (!sprite) {
      sprite = makeCanvas(size.w, size.h);
      const g = sprite.getContext('2d');
      if (g) paint(g);
      this.items.set(key, sprite);
      if (this.items.size > MAX_ITEMS) this.items.delete(this.items.keys().next().value as string);
    }
    return sprite;
  }
}

const MAX_ITEMS = 40;
