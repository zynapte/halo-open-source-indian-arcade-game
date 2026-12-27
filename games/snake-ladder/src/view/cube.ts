/** A tiny 3D cube renderer for the die: rotation matrices, lighting and flat-shaded faces. */
import { apply, IDENTITY, norm, rotX, rotY, type M3 } from '@halo/game-utils';
import { FACES, PIPS, type Face, type V3 } from './cube-data';

// Re-exported so the die code keeps one import for all of its 3D maths.
export { apply, axisAngle, IDENTITY, mul, rotX, rotY, rotZ, type M3 } from '@halo/game-utils';

const TAU = Math.PI * 2;
const LIGHT: V3 = norm([-0.25, -0.4, 0.9]);
const EYE = 7;

/** The rotation that turns the face showing `value` to face the viewer. */
export function faceToward(value: number): M3 {
  switch (value) {
    case 6:
      return rotY(Math.PI);
    case 2:
      return rotY(-Math.PI / 2);
    case 5:
      return rotY(Math.PI / 2);
    case 3:
      return rotX(Math.PI / 2);
    case 4:
      return rotX(-Math.PI / 2);
    default:
      return IDENTITY;
  }
}

export const faceNormal = (value: number): V3 =>
  FACES.find((f) => f.value === value)?.normal ?? [0, 0, 1];

export interface Camera {
  cx: number;
  cy: number;
  /** Pixels per cube half-edge. */
  scale: number;
}

type Pt = { x: number; y: number };

function project(cam: Camera, v: V3): Pt {
  const k = EYE / (EYE - v[2]);
  return { x: cam.cx + v[0] * cam.scale * k, y: cam.cy + v[1] * cam.scale * k };
}

function corner(f: Face, a: number, b: number): V3 {
  return [
    f.normal[0] + f.u[0] * a + f.v[0] * b,
    f.normal[1] + f.u[1] * a + f.v[1] * b,
    f.normal[2] + f.u[2] * a + f.v[2] * b,
  ];
}

function polygon(g: CanvasRenderingContext2D, pts: Pt[]): void {
  g.beginPath();
  pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
  g.closePath();
}

function shade(brightness: number, glow: number): string {
  const r = Math.round(Math.min(255, 238 * brightness + glow * 40));
  const gr = Math.round(Math.min(255, 232 * brightness + glow * 28));
  const b = Math.round(Math.min(255, 250 * brightness));
  return `rgb(${r},${gr},${b})`;
}

function drawPips(g: CanvasRenderingContext2D, face: Face, m: M3, cam: Camera): void {
  for (const [px, py] of PIPS[face.value] ?? []) {
    const ring: Pt[] = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (TAU / 12) * i;
      const du = px * 0.5 + Math.cos(a) * 0.15;
      const dv = py * 0.5 + Math.sin(a) * 0.15;
      ring.push(project(cam, apply(m, corner(face, du, dv))));
    }
    polygon(g, ring);
    g.fillStyle = '#231646';
    g.fill();
  }
}

/** Draw the cube under rotation `m`: back faces culled, others sorted and lit. `glow` warms the faces. */
export function drawCube(g: CanvasRenderingContext2D, m: M3, cam: Camera, glow: number): void {
  const visible = FACES.map((face) => ({ face, n: apply(m, face.normal) }))
    .filter(({ n }) => n[2] > 0.01)
    .sort((a, b) => a.n[2] - b.n[2]);
  g.lineJoin = 'round';
  for (const { face, n } of visible) {
    const light = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const quad = [
      corner(face, -1, -1),
      corner(face, 1, -1),
      corner(face, 1, 1),
      corner(face, -1, 1),
    ].map((c) => project(cam, apply(m, c)));
    polygon(g, quad);
    g.fillStyle = shade(0.74 + 0.34 * light, glow);
    g.strokeStyle = shade(0.6 + 0.3 * light, glow);
    g.lineWidth = cam.scale * 0.16;
    g.fill();
    g.stroke();
    drawPips(g, face, m, cam);
  }
}
