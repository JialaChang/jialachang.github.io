import type { WriteText } from './textSprites';
import { HUD } from './palette';
import { createRandom } from '../system/random';
import { orbitPoint } from '../system/starSystem';
import { isInView, type Viewport } from '../system/viewport';

const TAU = Math.PI * 2;
const INK = '208,218,236';
const SEGMENTS = 120;
const ASTEROIDS = 650;
// Radii as multiples of the system scale.
const BELT_RADIUS = 1.22;
const SCALE_RADIUS = 1.68;

export interface Plane {
  // Screen position of the star.
  x: number;
  y: number;
  tilt: number;
}

function point({ x, y, tilt }: Plane, radius: number, angle: number): [number, number] {
  const [px, py] = orbitPoint(radius, angle, tilt);
  return [x + px, y + py];
}

// A graduated orbit: bright just behind the planet, fading round the ecliptic.
export function drawOrbit(
  context: CanvasRenderingContext2D,
  plane: Plane,
  options: {
    radius: number;
    angle: number;
    highlighted: boolean;
    alpha: number;
    viewport: Viewport;
  },
): void {
  const { radius, angle, highlighted, alpha, viewport } = options;
  const color = highlighted ? HUD : INK;
  const step = TAU / SEGMENTS;

  // Close up, an orbit is far larger than the screen and most of it can be skipped.
  const bend = radius * (1 - Math.cos(step / 2)) + 2;
  for (let i = 0; i < SEGMENTS; i++) {
    const from = point(plane, radius, angle - i * step);
    const to = point(plane, radius, angle - (i + 1) * step);
    const centre = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
    const half = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
    if (!isInView(viewport, ...centre, half + bend)) continue;
    const middle = angle - (i + 0.5) * step;
    const trail = (1 - i / SEGMENTS) ** 4;
    // The far side is dimmer, which gives the plane depth.
    const depth = Math.sin(middle) > 0 ? 1 : 0.55;
    const strength = ((highlighted ? 0.3 : 0.13) + trail * 0.6) * depth * alpha;
    context.strokeStyle = `rgba(${color},${strength})`;
    context.lineWidth = 0.7 + trail * 1.4;
    context.beginPath();
    context.moveTo(...from);
    for (let j = 1; j < 3; j++) {
      context.lineTo(...point(plane, radius, angle - (i + j / 3) * step));
    }
    context.lineTo(...to);
    context.stroke();
  }

  context.strokeStyle = `rgba(${color},${(highlighted ? 0.55 : 0.26) * alpha})`;
  context.lineWidth = 0.8;
  context.beginPath();
  for (let degrees = 0; degrees < 360; degrees += 10) {
    const at = (degrees / 360) * TAU;
    const [px, py] = point(plane, radius, at);
    if (!isInView(viewport, px, py, 8)) continue;
    const length = Math.hypot(px - plane.x, py - plane.y) || 1;
    const reach = degrees % 90 === 0 ? 7 : 2.5;
    context.moveTo(px, py);
    context.lineTo(px - ((px - plane.x) / length) * reach, py - ((py - plane.y) / length) * reach);
  }
  context.stroke();
}

// The outer bearing scale, like the rim of an astrolabe.
export function drawBearingScale(
  context: CanvasRenderingContext2D,
  plane: Plane,
  scale: number,
  zoom: number,
  alpha: number,
  write: WriteText,
): void {
  // Faded out entirely in a close-up.
  if (alpha < 0.005) return;
  const radius = scale * SCALE_RADIUS * zoom;
  context.lineWidth = 0.7;
  for (const [factor, strength] of [
    [1, 0.16],
    [1.035, 0.07],
  ] as const) {
    context.strokeStyle = `rgba(${INK},${strength * alpha})`;
    context.beginPath();
    for (let i = 0; i <= 180; i++) {
      context.lineTo(...point(plane, radius * factor, (i / 180) * TAU));
    }
    context.stroke();
  }

  context.strokeStyle = `rgba(${INK},${0.22 * alpha})`;
  context.beginPath();
  for (let degrees = 0; degrees < 360; degrees += 3) {
    const at = (degrees / 360) * TAU;
    context.moveTo(...point(plane, radius, at));
    context.lineTo(...point(plane, radius * (degrees % 30 === 0 ? 1.035 : 1.012), at));
  }
  context.stroke();

  for (let degrees = 0; degrees < 360; degrees += 60) {
    const [px, py] = point(plane, radius * 1.075, (degrees / 360) * TAU);
    write(context, `${String(degrees).padStart(3, '0')}°`, px, py + 3, {
      font: '300 9px "IBM Plex Mono", monospace',
      size: 9,
      color: INK,
      alpha: 0.4 * alpha,
      align: 'center',
    });
  }
}

export function createAsteroids() {
  const random = createRandom(808);
  return Array.from({ length: ASTEROIDS }, () => ({
    radius: BELT_RADIUS + (random() + random() - 1) * 0.07,
    angle: random() * TAU,
    lift: (random() - 0.5) * 0.02,
    size: 0.5 + random() ** 4 * 1.8,
    alpha: 0.2 + random() * 0.45,
  }));
}

export function drawAsteroids(
  context: CanvasRenderingContext2D,
  plane: Plane,
  asteroids: ReturnType<typeof createAsteroids>,
  options: { scale: number; zoom: number; time: number; alpha: number; viewport: Viewport },
): void {
  const { scale, zoom, time, alpha, viewport } = options;
  const opacity = context.globalAlpha;
  context.fillStyle = 'rgb(182,168,150)';
  for (const rock of asteroids) {
    const angle = rock.angle + time * 0.075;
    const [px, py] = point(plane, scale * rock.radius * zoom, angle);
    const y = py + rock.lift * scale * zoom;
    if (!isInView(viewport, px, y, rock.size)) continue;
    context.globalAlpha = opacity * rock.alpha * alpha;
    context.fillRect(px, y, rock.size, rock.size);
  }
  context.globalAlpha = opacity;
}
