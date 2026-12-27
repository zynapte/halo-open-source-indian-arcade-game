import { label } from './draw';

interface Pop {
  x: number;
  y: number;
  life: number;
  text: string;
  color: string;
}

const POP_MS = 900;

/** Floating labels such as "+24 tip": purely visual. */
export class Pops {
  private list: Pop[] = [];

  add(x: number, y: number, text: string, color: string): void {
    this.list.push({ x, y, life: POP_MS, text, color });
  }

  update(dtMs: number): void {
    this.list.forEach((p) => {
      p.life -= dtMs;
      p.y -= (dtMs / 1000) * 24;
    });
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(g: CanvasRenderingContext2D): void {
    this.list.forEach((p) => {
      g.globalAlpha = Math.min(1, p.life / 300);
      label(g, p.text, { x: p.x, y: p.y }, { font: '800 20px', color: p.color, align: 'center' });
    });
    g.globalAlpha = 1;
  }
}
