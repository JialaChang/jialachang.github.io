import { collectorPoint, createSwarm, OUTER, TRUSSES } from '../system/dysonSwarm';
import { createFbm, smoothstep } from '@/math/noise';
import {
  CORONA_REACH,
  createCorona,
  createGlow,
  createProminenceImage,
  GLOW_REACH,
  PROMINENCE_REACH,
} from './corona';

const TAU = Math.PI * 2;
// The star can be inspected close up, so its surface needs some resolution.
const SURFACE_SIZE = 256;

const TRUSS_STEPS = 160;
// Turns per second of the two corona layers, which turn opposite ways so the rays shimmer
// rather than wheel round together.
const CORONA_SPIN = [0.006, -0.0045] as const;
const CORONA_OPACITY = 0.62;
// Radians per second.
const SURFACE_SPIN = 0.03;
// How far, and how fast, the corona swells and settles.
const BREATH = { depth: 0.015, speed: 0.9 };

const PANEL_TRANSIT = 'rgba(52,26,14,0.95)';
const PANEL_SHADOW = 'rgba(132,108,92,0.5)';
const PANEL_SUNLIT = 'rgb(255,200,150)';

export interface StarFrame {
  x: number;
  y: number;
  zoom: number;
  scale: number;
  time: number;
}

// Convection cells on the photosphere, with the limb darkening of a real star.
function createPhotosphere(seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SURFACE_SIZE;
  canvas.height = SURFACE_SIZE;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const cells = createFbm(seed);
  const image = context.createImageData(SURFACE_SIZE, SURFACE_SIZE);
  const half = SURFACE_SIZE / 2;

  for (let row = 0; row < SURFACE_SIZE; row++) {
    for (let column = 0; column < SURFACE_SIZE; column++) {
      const x = (column + 0.5 - half) / half;
      const y = (row + 0.5 - half) / half;
      const distance = Math.hypot(x, y);
      if (distance >= 1) continue;
      const z = Math.sqrt(1 - distance * distance);
      const n = smoothstep(0.3, 0.72, cells(x * 6, y * 6, z * 6, 4));
      const limb = 0.55 + 0.45 * z;
      image.data.set(
        [
          255 * (0.9 + 0.1 * n) * Math.min(1, limb + 0.12),
          (172 + 74 * n) * limb,
          (96 + 108 * n) * limb * limb,
          255 * smoothstep(1, 0.95, distance),
        ],
        (row * SURFACE_SIZE + column) * 4,
      );
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

export class PrimaryStar {
  private readonly photosphere = createPhotosphere(71);
  // A second layer turning the other way makes the granulation seem to churn.
  private readonly churn = createPhotosphere(113);
  private readonly swarm = createSwarm();
  private readonly glow = createGlow(29);
  private readonly coronas = [createCorona(41), createCorona(83)];
  private readonly prominences = createProminenceImage(59);

  radius({ scale, zoom }: StarFrame): number {
    return scale * 0.06 * zoom ** 0.6;
  }

  // How far from its centre the star and its collectors draw anything.
  reach(frame: StarFrame): number {
    const swarm = frame.scale * OUTER * frame.zoom ** 0.6 * 1.05;
    return Math.max(this.radius(frame) * GLOW_REACH, swarm);
  }

  drawBody(context: CanvasRenderingContext2D, frame: StarFrame): void {
    const { x, y, time } = frame;
    const radius = this.radius(frame);

    context.save();
    context.translate(x, y);
    // Light adds up, like the glare of a real star.
    context.globalCompositeOperation = 'lighter';
    const glow = radius * GLOW_REACH;
    context.drawImage(this.glow, -glow, -glow, glow * 2, glow * 2);
    const opacity = context.globalAlpha;
    context.globalAlpha = opacity * CORONA_OPACITY;
    this.coronas.forEach((corona, index) => {
      const swell = 1 + BREATH.depth * Math.sin(time * BREATH.speed + index * 2.4);
      const reach = radius * CORONA_REACH * swell;
      const turn = time * CORONA_SPIN[index]! * TAU;
      context.rotate(turn);
      context.drawImage(corona, -reach, -reach, reach * 2, reach * 2);
      context.rotate(-turn);
    });
    // Rooted in the surface, so they turn with it; the disc then hides their far side.
    context.globalAlpha = opacity;
    context.rotate(time * SURFACE_SPIN);
    const prominence = radius * PROMINENCE_REACH;
    context.drawImage(this.prominences, -prominence, -prominence, prominence * 2, prominence * 2);
    context.restore();

    context.save();
    context.translate(x, y);
    context.rotate(time * SURFACE_SPIN);
    context.drawImage(this.photosphere, -radius, -radius, radius * 2, radius * 2);
    context.rotate(-time * 0.075);
    context.globalAlpha *= 0.45;
    context.drawImage(this.churn, -radius, -radius, radius * 2, radius * 2);
    context.restore();
  }

  // Call once for the half behind the star and once for the half in front.
  drawCollectors(context: CanvasRenderingContext2D, frame: StarFrame, front: boolean): void {
    for (const truss of TRUSSES) this.drawTruss(context, frame, truss, front);
    this.drawSwarm(context, frame, front);
  }

  private drawSwarm(context: CanvasRenderingContext2D, frame: StarFrame, front: boolean): void {
    const { x, y, zoom, scale, time } = frame;
    const reach = scale * zoom ** 0.6;
    const starRadius = this.radius(frame);
    const grow = Math.min(1.6, Math.max(0.8, reach / 420));

    // Building a colour string for each panel is the costly part, so panels that share a
    // colour are drawn together and only their opacity is set one by one.
    const opacity = context.globalAlpha;
    const transits: number[] = [];
    const shadows: number[] = [];
    // The sunlit panels use this unless they are catching the light.
    context.fillStyle = PANEL_SUNLIT;

    for (const collector of this.swarm) {
      const point = collectorPoint(collector, time);
      if (point.front !== front) continue;
      const px = x + point.x * collector.radius * reach;
      const py = y + point.y * collector.radius * reach;
      const size = collector.size * grow;
      if (front) {
        // Seen from behind, a panel is dark; against the photosphere it is a transit.
        const batch = Math.hypot(px - x, py - y) < starRadius ? transits : shadows;
        batch.push(px - size / 2, py - size / 2, size);
      } else {
        // The far side faces us with its sunlit surface, and a few panels catch the light.
        const glint = Math.max(0, Math.sin(point.angle * 2 + collector.glintPhase)) ** 60;
        const light = 0.32 + 0.3 * Math.max(0, -Math.sin(point.angle)) + glint * 0.6;
        // A fainter glint than this shifts the colour by one step at most.
        const glints = glint > 0.01;
        if (glints) context.fillStyle = `rgb(255,${200 + 55 * glint},${150 + 105 * glint})`;
        context.globalAlpha = opacity * Math.min(1, light);
        context.fillRect(px - size / 2, py - size / 2, size, size);
        if (glints) context.fillStyle = PANEL_SUNLIT;
      }
    }

    context.globalAlpha = opacity;
    for (const [color, batch] of [
      [PANEL_TRANSIT, transits],
      [PANEL_SHADOW, shadows],
    ] as const) {
      context.fillStyle = color;
      for (let i = 0; i < batch.length; i += 3) {
        context.fillRect(batch[i]!, batch[i + 1]!, batch[i + 2]!, batch[i + 2]!);
      }
    }
  }

  private drawTruss(
    context: CanvasRenderingContext2D,
    frame: StarFrame,
    truss: (typeof TRUSSES)[number],
    front: boolean,
  ): void {
    const { x, y, zoom, scale, time } = frame;
    const size = scale * truss.radius * zoom ** 0.6;
    const cos = Math.cos(truss.tilt);
    const sin = Math.sin(truss.tilt);
    const point = (angle: number, shrink: number): [number, number] => {
      const ex = Math.cos(angle) * size * shrink;
      const ey = Math.sin(angle) * size * shrink * truss.squash;
      return [x + ex * cos - ey * sin, y + ex * sin + ey * cos];
    };
    // Part of each ring is still under construction.
    const gapStart = time * truss.speed;
    const inGap = (angle: number) => {
      const offset = (((angle - gapStart) % TAU) + TAU) % TAU;
      return offset < truss.gap;
    };
    const visible = (angle: number) => Math.sin(angle) > 0 === front && !inGap(angle);
    const inner = 1 - Math.max(0.025, 3 / size);
    const step = TAU / TRUSS_STEPS;

    // The inner face of the far side is sunlit; the near side shows its shadowed back.
    context.strokeStyle = front ? 'rgba(96,80,70,0.85)' : 'rgba(255,206,160,0.5)';
    context.lineWidth = Math.max(0.5, size * 0.004);
    context.beginPath();
    for (const shrink of [1, inner]) {
      let drawing = false;
      for (let i = 0; i <= TRUSS_STEPS; i++) {
        const angle = i * step;
        if (!visible(angle)) {
          drawing = false;
          continue;
        }
        const [px, py] = point(angle, shrink);
        if (drawing) context.lineTo(px, py);
        else context.moveTo(px, py);
        drawing = true;
      }
    }
    // Diagonal bracing between the rails, once the ring is large enough to show it.
    if (size > 70) {
      for (let i = 0; i < TRUSS_STEPS; i++) {
        const angle = i * step;
        if (!visible(angle) || !visible(angle + step)) continue;
        context.moveTo(...point(angle, i % 2 ? inner : 1));
        context.lineTo(...point(angle + step, i % 2 ? 1 : inner));
      }
    }
    context.stroke();

    // Assembly craft at the open ends of the gap.
    for (const angle of [gapStart, gapStart + truss.gap]) {
      if (Math.sin(angle) > 0 !== front) continue;
      const [px, py] = point(angle, (1 + inner) / 2);
      const blink = 0.5 + 0.5 * Math.sin(time * 3 + angle * 5);
      context.fillStyle = `rgba(255,236,210,${0.4 + 0.6 * blink})`;
      context.fillRect(px - 1, py - 1, 2, 2);
    }
  }
}
