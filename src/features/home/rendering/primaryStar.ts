import { collectorPoint, createSwarm, OUTER, TRUSSES } from '../system/dysonSwarm';
import { createFbm, smoothstep } from '../system/noise';
import { createSprite } from './sprites';

const TAU = Math.PI * 2;
// The star can be inspected close up, so its surface needs some resolution.
const SURFACE_SIZE = 256;

const TRUSS_STEPS = 160;
// Reach of the widest halo layer, in star radii.
const HALO_REACH = 9;
const HALO_SIZE = 512;
const STREAMERS = 24;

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

// Three layers of light around the star, flattened into one image.
function createHalo(): HTMLCanvasElement {
  return createSprite(HALO_SIZE, HALO_SIZE, (context) => {
    const centre = HALO_SIZE / 2;
    const radius = centre / HALO_REACH;
    for (const [reach, alpha] of [
      [HALO_REACH, 0.1],
      [4, 0.2],
      [1.9, 0.5],
    ] as const) {
      const outer = radius * reach;
      const gradient = context.createRadialGradient(
        centre,
        centre,
        radius * 0.8,
        centre,
        centre,
        outer,
      );
      gradient.addColorStop(0, `rgba(255,186,118,${alpha})`);
      gradient.addColorStop(0.35, `rgba(255,150,86,${alpha * 0.28})`);
      gradient.addColorStop(1, 'rgba(255,130,70,0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, HALO_SIZE, HALO_SIZE);
    }
  });
}

// One coronal streamer, fading from left to right.
function createStreamer(): HTMLCanvasElement {
  return createSprite(64, 1, (context) => {
    const gradient = context.createLinearGradient(0, 0, 64, 0);
    gradient.addColorStop(0, 'rgba(255,196,130,0.18)');
    gradient.addColorStop(1, 'rgba(255,196,130,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 1);
  });
}

export class PrimaryStar {
  private readonly photosphere = createPhotosphere(71);
  // A second layer turning the other way makes the granulation seem to churn.
  private readonly churn = createPhotosphere(113);
  private readonly swarm = createSwarm();
  private readonly halo = createHalo();
  private readonly streamer = createStreamer();

  radius({ scale, zoom }: StarFrame): number {
    return scale * 0.06 * zoom ** 0.6;
  }

  // How far from its centre the star and its collectors draw anything.
  reach(frame: StarFrame): number {
    const swarm = frame.scale * OUTER * frame.zoom ** 0.6 * 1.05;
    return Math.max(this.radius(frame) * HALO_REACH, swarm);
  }

  drawBody(context: CanvasRenderingContext2D, frame: StarFrame): void {
    const { x, y, time } = frame;
    const radius = this.radius(frame);

    const halo = radius * HALO_REACH;
    context.drawImage(this.halo, x - halo, y - halo, halo * 2, halo * 2);

    // Coronal streamers that slowly lengthen and recede.
    const width = Math.max(0.5, radius * 0.05);
    for (let i = 0; i < STREAMERS; i++) {
      const angle = (i / STREAMERS) * TAU + Math.sin(i * 7.3) * 0.08 + time * 0.012;
      const length = radius * (1.7 + 1.3 * Math.abs(Math.sin(i * 2.7 + time * 0.25)));
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.drawImage(this.streamer, radius, -width / 2, length - radius, width);
      context.restore();
    }

    context.save();
    context.translate(x, y);
    context.rotate(time * 0.03);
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
