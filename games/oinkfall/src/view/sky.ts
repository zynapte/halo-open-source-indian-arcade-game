import type { View } from '@halo/game-utils';

/** A soft night-blue backdrop with a few slow stars, matching the rest of the app. */
export function drawSky(g: CanvasRenderingContext2D, view: View, time: number): void {
  const grad = g.createLinearGradient(0, 0, 0, view.height);
  grad.addColorStop(0, '#141a4d');
  grad.addColorStop(1, '#0c1040');
  g.fillStyle = grad;
  g.fillRect(0, 0, view.width, view.height);
  g.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 28; i += 1) {
    const x = (((i * 137) % 100) / 100) * view.width;
    const y = ((((i * 61) % 100) / 100) * view.height + time * 0.004 * (1 + (i % 3))) % view.height;
    g.fillRect(x, y, 1.6, 1.6);
  }
}
