import { motionReduced } from '@halo/game-utils';
import { CONFIG } from '../config';
import { drawGlow, drawPieces, drawPopups } from './effects-draw';
import {
  TAU,
  type Beam,
  type Bolt,
  type Glint,
  type Piece,
  type Popup,
  type Pt,
  type Ring,
  type Timed,
} from './effects-types';

export type { Popup, Pt } from './effects-types';

const SECOND = 1000;
const GRAVITY = 1100;
const SHAKE_DECAY = 6;

/** Every visual flourish: shards and sparks, rings, beams, lightning, glints, score popups, shake and flash. */
export class Effects {
  private pieces: Piece[] = [];
  private rings: Ring[] = [];
  private beams: Beam[] = [];
  private bolts: Bolt[] = [];
  private glints: Glint[] = [];
  private popups: Popup[] = [];
  private shakePx = 0;
  flash = 0;

  /** A candy bursting into spinning shards and a few sparks. */
  shatter(at: Pt, color: string, size: number): void {
    for (let i = 0; i < 7; i += 1) {
      const a = (TAU / 7) * i + Math.random() * 0.6;
      const v = size * (2.2 + Math.random() * 2.2);
      this.pieces.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - size * 1.4,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 16,
        size: size * (0.14 + Math.random() * 0.1),
        life: 0.7,
        color,
        shard: true,
      });
    }
    this.sparks(at, '#FFFFFF', 4, size * 3);
  }

  sparks(at: Pt, color: string, count: number, speed: number): void {
    if (motionReduced()) return;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.pieces.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        rot: 0,
        vr: 0,
        size: 2 + Math.random() * 2,
        life: 0.55,
        color,
        shard: false,
      });
    }
  }

  ring(at: Pt, color: string, radius: number): void {
    this.rings.push({ ...at, age: 0, max: 420, color, radius });
  }

  beam(from: Pt, to: Pt, color: string, width: number): void {
    this.beams.push({ from, to, age: 0, max: 380, color, width });
  }

  /** A jagged lightning bolt from `from` to `to`. */
  bolt(from: Pt, to: Pt, color: string): void {
    const path: Pt[] = [from];
    const steps = 6;
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      path.push({
        x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 22,
        y: from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 22,
      });
    }
    path.push(to);
    this.bolts.push({ path, age: 0, max: 300, color });
  }

  glint(at: Pt, color: string, size: number): void {
    this.glints.push({ ...at, age: 0, max: 500, color, size });
  }

  popup(at: Pt, text: string, color: string, size: number): void {
    this.popups.push({ ...at, text, age: 0, max: CONFIG.timing.popupMs + 300, color, size });
  }

  shake(px: number): void {
    if (motionReduced()) return;
    this.shakePx = Math.max(this.shakePx, px);
  }

  /** Current screen-shake offset in px. */
  offset(): Pt {
    return { x: (Math.random() - 0.5) * this.shakePx, y: (Math.random() - 0.5) * this.shakePx };
  }

  update(dtMs: number): void {
    const dt = dtMs / SECOND;
    this.pieces = this.pieces.filter((p) => (p.life -= dt) > 0);
    for (const p of this.pieces) {
      p.vy += GRAVITY * dt * (p.shard ? 1 : 0.6);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    for (const list of [
      this.rings,
      this.beams,
      this.bolts,
      this.glints,
      this.popups,
    ] as Timed[][]) {
      list.forEach((e) => (e.age += dtMs));
    }
    this.rings = this.rings.filter((e) => e.age < e.max);
    this.beams = this.beams.filter((e) => e.age < e.max);
    this.bolts = this.bolts.filter((e) => e.age < e.max);
    this.glints = this.glints.filter((e) => e.age < e.max);
    this.popups = this.popups.filter((e) => e.age < e.max);
    this.shakePx = Math.max(0, this.shakePx - SHAKE_DECAY * this.shakePx * dt - 4 * dt);
    this.flash = Math.max(0, this.flash - dt * 3);
  }

  draw(g: CanvasRenderingContext2D): void {
    g.save();
    g.globalCompositeOperation = 'lighter';
    drawGlow(g, { rings: this.rings, beams: this.beams, bolts: this.bolts, glints: this.glints });
    g.restore();
    drawPieces(g, this.pieces);
    drawPopups(g, this.popups);
  }
}
