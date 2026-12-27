import { axisAngle, IDENTITY, mul, rotX, rotY, type M3 } from '@halo/game-utils';
import { CONFIG, shooterHome } from '../config';
import type { Hit, Marble } from '../logic/physics';
import { speedOf } from '../logic/physics';
import { hueOf, type Scale } from './draw';
import { Fx } from './fx';
import { drawShadow, drawSphere, type Disc } from './sphere';

const HOP_MS = 1100;
const GRAVITY = 150;
const HOP_BOUNCE = 0.5;
const SECOND = 1000;
const FAST = 45;

interface Roll {
  m: M3;
  x: number;
  y: number;
}

/** A target that has just been knocked out: it flies off the ring in an arc, bounces and fades. */
interface Hop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  hue: number;
  age: number;
  m: M3;
}

/** The 3D feel of the court: marbles roll and shine, cast shadows, throw dust and sparks, and hop out. */
export class Stage {
  readonly fx = new Fx();
  private rolls = new Map<number, Roll>();
  private hops: Hop[] = [];
  private clock = 0;

  /** Roll each marble's surface by the distance it travelled since the last frame. */
  sync(marbles: readonly Marble[]): void {
    const alive = new Set<number>();
    for (const m of marbles) {
      alive.add(m.id);
      const r = this.rolls.get(m.id) ?? { m: IDENTITY, x: m.x, y: m.y };
      const dx = m.x - r.x;
      const dy = m.y - r.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1e-4) r.m = mul(axisAngle([-dy, dx, 0], dist / CONFIG.marbleRadius), r.m);
      r.x = m.x;
      r.y = m.y;
      this.rolls.set(m.id, r);
    }
    for (const id of this.rolls.keys()) if (!alive.has(id)) this.rolls.delete(id);
  }

  /** Current surface orientation of a marble (identity until it has rolled). */
  orientation(id: number): M3 {
    return this.rolls.get(id)?.m ?? IDENTITY;
  }

  hit(h: Hit): void {
    this.fx.hit(h);
  }

  /** A marble left the ring: send it flying and spray sparks. */
  knockOut(m: Marble): void {
    const { ring } = CONFIG;
    const ax = m.x - ring.x;
    const ay = m.y - ring.y;
    const len = Math.hypot(ax, ay) || 1;
    const speed = Math.max(24, speedOf(m) * 0.45);
    const orient = this.rolls.get(m.id)?.m ?? IDENTITY;
    this.hops.push({
      x: m.x,
      y: m.y,
      vx: (ax / len) * speed,
      vy: (ay / len) * speed,
      z: 0,
      vz: 34,
      hue: hueOf(m),
      age: 0,
      m: orient,
    });
    this.fx.burst(m, `hsl(${hueOf(m)} 90% 70%)`, 14, 70);
    this.fx.jolt(0.35);
  }

  /** Confetti when the ring is cleared. */
  celebrate(): void {
    for (let i = 0; i < 40; i += 1) {
      const hue = CONFIG.marbleHues[i % CONFIG.marbleHues.length] ?? 200;
      const at = {
        x: CONFIG.ring.x + (Math.random() - 0.5) * 30,
        y: CONFIG.ring.y + (Math.random() - 0.5) * 30,
      };
      this.fx.burst(at, `hsl(${hue} 90% 65%)`, 1, 70);
    }
  }

  update(dtMs: number, marbles: readonly Marble[]): void {
    const dt = dtMs / SECOND;
    this.clock += dt;
    this.fx.update(dtMs);
    this.sync(marbles);
    for (const m of marbles) if (speedOf(m) > FAST && Math.random() < dtMs * 0.02) this.fx.dust(m);
    this.hops.forEach((h) => this.stepHop(h, dt, dtMs));
    this.hops = this.hops.filter((h) => h.age < HOP_MS);
  }

  private stepHop(h: Hop, dt: number, dtMs: number): void {
    h.age += dtMs;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.vx *= 0.985;
    h.vy *= 0.985;
    h.vz -= GRAVITY * dt;
    h.z += h.vz * dt;
    if (h.z < 0) {
      h.z = 0;
      h.vz = Math.abs(h.vz) * HOP_BOUNCE;
    }
    h.m = mul(
      axisAngle([-h.vy, h.vx, 0], (Math.hypot(h.vx, h.vy) * dt) / CONFIG.marbleRadius),
      h.m,
    );
  }

  private disc(s: Scale, at: { x: number; y: number }, lift: number): Disc {
    return {
      x: s.x + at.x * s.k,
      y: s.y + at.y * s.k - lift * s.k * 0.6,
      r: CONFIG.marbleRadius * s.k * (1 + lift * 0.012),
    };
  }

  /** Streak behind a fast marble. */
  private trail(g: CanvasRenderingContext2D, s: Scale, m: Marble): void {
    const speed = speedOf(m);
    if (speed < FAST) return;
    const len = Math.min(speed * 0.05, 7) * s.k;
    const x = s.x + m.x * s.k;
    const y = s.y + m.y * s.k;
    const grad = g.createLinearGradient(x, y, x - (m.vx / speed) * len, y - (m.vy / speed) * len);
    grad.addColorStop(0, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = grad;
    g.lineWidth = CONFIG.marbleRadius * s.k * 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - (m.vx / speed) * len, y - (m.vy / speed) * len);
    g.stroke();
  }

  drawMarbles(g: CanvasRenderingContext2D, s: Scale, marbles: readonly Marble[]): void {
    this.fx.drawWaves(g, s);
    marbles.forEach((m) => drawShadow(g, this.disc(s, m, 0), 0));
    this.hops.forEach((h) => drawShadow(g, this.disc(s, h, 0), h.z * s.k));
    marbles.forEach((m) => this.trail(g, s, m));
    for (const m of marbles) {
      const orient = this.rolls.get(m.id)?.m ?? IDENTITY;
      drawSphere(g, this.disc(s, m, 0), {
        hue: hueOf(m),
        steel: m.kind === 'shooter',
        orient,
        alpha: 1,
      });
    }
    this.hops.forEach((h) => {
      const alpha = Math.min(1, (HOP_MS - h.age) / 350);
      drawSphere(g, this.disc(s, h, h.z), { hue: h.hue, steel: false, orient: h.m, alpha });
    });
  }

  /** The shooter waiting to be flicked: hovering with a bob, or pulled back on its band. */
  drawShooter(g: CanvasRenderingContext2D, s: Scale, pull: { x: number; y: number } | null): void {
    const home = shooterHome();
    const at = pull ? { x: home.x + pull.x, y: home.y + pull.y } : home;
    const lift = pull ? 3.2 : 2.2 + Math.sin(this.clock * 3) * 0.7;
    const spin = mul(rotX(this.clock * 0.7), rotY(this.clock * 1.1));
    drawShadow(g, this.disc(s, at, 0), lift * s.k);
    drawSphere(g, this.disc(s, at, lift), { hue: 0, steel: true, orient: spin, alpha: 1 });
  }

  drawParticles(g: CanvasRenderingContext2D, s: Scale): void {
    this.fx.drawParticles(g, s);
  }

  /** Screen shake offset in px. */
  shake(s: Scale): { x: number; y: number } {
    return this.fx.offset(s);
  }
}
