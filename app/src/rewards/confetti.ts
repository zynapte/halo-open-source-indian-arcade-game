interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
  life: number;
  maxLife: number;
}

const COLORS = ['#FFD700', '#00F0FF', '#FF2A85', '#10B981', '#F59E0B', '#FFFFFF'];

export class ConfettiCanvas {
  private particles: ConfettiParticle[] = [];
  private animId: number | null = null;
  private lastT = 0;

  burst(canvas: HTMLCanvasElement): void {
    this.stop();
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const originX = rect.width / 2;
    const originY = 24;

    for (let i = 0; i < 48; i++) {
      const angle = Math.PI * (0.15 + 0.7 * Math.random());
      const speed = 2.5 + Math.random() * 5.5;
      const life = 600 + Math.random() * 600;
      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1),
        vy: -Math.sin(angle) * speed * 0.7,
        size: 4 + Math.random() * 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        alpha: 1,
        life,
        maxLife: life,
      });
    }

    this.lastT = performance.now();
    this.loop(canvas);
  }

  private loop(canvas: HTMLCanvasElement): void {
    const step = (now: number): void => {
      const dt = now - this.lastT;
      this.lastT = now;
      this.update(dt);
      this.draw(canvas);

      if (this.particles.length > 0) {
        this.animId = requestAnimationFrame(step);
      }
    };
    this.animId = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.vx *= 0.985;
      p.rotation += p.vRot;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }
  }

  private draw(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }

  stop(): void {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    this.particles.length = 0;
  }
}
