import type { Block } from '../logic/block';

export interface DebrisBlock {
  block: Block;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vRot: number;
  alpha: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  debrisList: DebrisBlock[] = [];
  texts: FloatingText[] = [];

  addDebris(block: Block, dir: -1 | 1, axis: 'x' | 'z'): void {
    this.debrisList.push({
      block,
      vx: axis === 'x' ? dir * (40 + Math.random() * 50) : 0,
      vy: 0,
      vz: axis === 'z' ? dir * (40 + Math.random() * 50) : 0,
      rot: 0,
      vRot: dir * (2 + Math.random() * 3),
      alpha: 1,
    });
  }

  addText(x: number, y: number, text: string, color = '#00E5A8'): void {
    this.texts.push({
      x,
      y,
      text,
      color,
      alpha: 1,
      vy: -45,
      life: 0,
      maxLife: 0.9,
    });
  }

  update(dt: number): void {
    for (let i = this.debrisList.length - 1; i >= 0; i--) {
      const d = this.debrisList[i]!;
      d.vy += 450 * dt; // Gravity
      d.block.x += d.vx * dt;
      d.block.z += d.vz * dt;
      d.block.y -= (d.vy * dt) / 26; // Match isometric scale
      d.rot += d.vRot * dt;
      d.alpha -= dt * 0.8;
      if (d.alpha <= 0) {
        this.debrisList.splice(i, 1);
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i]!;
      t.life += dt;
      if (t.life >= t.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.alpha = Math.max(0, 1 - t.life / t.maxLife);
    }
  }

  renderTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const t of this.texts) {
      ctx.globalAlpha = t.alpha;
      ctx.fillStyle = t.color;
      ctx.font = 'bold 22px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  clear(): void {
    this.debrisList = [];
    this.texts = [];
  }
}
