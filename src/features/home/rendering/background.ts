import { createFbm, smoothstep } from '../system/noise';
import { generateStars, SKY_MARGIN, type Star } from '../system/starCatalog';
import type { Viewport } from '../system/viewport';

// Only the few stars above this twinkle, and only the very brightest get a halo.
const BRIGHT_THRESHOLD = 0.55;
const HALO_THRESHOLD = 0.88;
const NEBULA_WIDTH = 440;
const NEBULA_HEIGHT = 260;

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext('2d') };
}

// A faint, cold cloud in one corner: this system's own sky rather than the Milky Way.
// Rendered small on purpose; upscaling it is what keeps it soft.
function createNebula(): HTMLCanvasElement {
  const { canvas, context } = createCanvas(NEBULA_WIDTH, NEBULA_HEIGHT);
  if (!context) return canvas;
  const density = createFbm(7);
  const warmth = createFbm(19);
  const dust = createFbm(31);
  const image = context.createImageData(NEBULA_WIDTH, NEBULA_HEIGHT);

  for (let y = 0; y < NEBULA_HEIGHT; y++) {
    for (let x = 0; x < NEBULA_WIDTH; x++) {
      const u = x / NEBULA_WIDTH;
      const v = y / NEBULA_HEIGHT;
      const falloff = Math.max(0, 1 - Math.hypot((u - 0.22) * 1.3, (v - 0.3) * 1.8));
      const warm = smoothstep(0.45, 0.7, warmth(u * 3, v * 3, 0, 3));
      // Warping the sample position breaks the cloud into filaments.
      const bend = warmth(u * 6 + 4, v * 6, 0, 4) * 2.2;
      const cloud = smoothstep(0.3, 0.68, density(u * 4 + bend, v * 4 + bend, 0, 6) * falloff);
      const lanes = 1 - 0.85 * smoothstep(0.48, 0.7, dust(u * 9 + bend, v * 9, 0, 5));
      const alpha = 255 * cloud * lanes * 0.24;
      image.data.set(
        [70 + 58 * warm, 92 + 4 * warm, 128 - 44 * warm, alpha],
        (y * NEBULA_WIDTH + x) * 4,
      );
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

// How far each layer shifts, in pixels per viewport of pointer travel. The pointer stays within
// half a viewport of the centre, so the sky layers must keep within twice SKY_MARGIN.
const PARALLAX = { deep: 16, bright: 48 } as const;
// The bright stars only twinkle, so they can be repainted at a fraction of the frame rate.
const FRAMES_PER_TWINKLE = 4;

export interface SkyLayers {
  // The nebula and faint stars, painted only on resize.
  deep: HTMLCanvasElement;
  bright: CanvasRenderingContext2D;
}

// The sky lives on its own canvases, which the compositor slides without repainting.
export class Background {
  private readonly nebula = createNebula();
  private twinklers: Star[] = [];
  private viewport: Viewport = { width: 0, height: 0 };
  private frame = 0;
  private pixelRatio = 1;

  constructor(private readonly layers: SkyLayers) {}

  resize(viewport: Viewport, pixelRatio: number): void {
    this.viewport = viewport;
    this.frame = 0;
    this.pixelRatio = pixelRatio;
    const stars = generateStars(viewport.width, viewport.height);
    this.twinklers = stars.filter((star) => star.brightness > BRIGHT_THRESHOLD);
    const { deep, bright } = this.layers;
    for (const canvas of [deep, bright.canvas as HTMLCanvasElement]) {
      const width = viewport.width + SKY_MARGIN * 2;
      const height = viewport.height + SKY_MARGIN * 2;
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      // The margin hangs past every edge, so sliding the layer never exposes one.
      Object.assign(canvas.style, {
        left: `${-SKY_MARGIN}px`,
        top: `${-SKY_MARGIN}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      canvas.getContext('2d')?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
    this.paintDeep(stars.filter((star) => star.brightness <= BRIGHT_THRESHOLD));
  }

  private paintDeep(stars: Star[]): void {
    const context = this.layers.deep.getContext('2d');
    if (!context) return;
    const { width, height } = this.viewport;
    context.translate(SKY_MARGIN, SKY_MARGIN);
    context.imageSmoothingQuality = 'high';
    context.drawImage(this.nebula, -width * 0.1, -height * 0.1, width * 1.2, height * 1.2);
    for (const { x, y, brightness, color } of stars) {
      context.fillStyle = `rgba(${color},${Math.min(1, 0.2 + brightness * 1.4)})`;
      context.beginPath();
      context.arc(x, y, 0.35 + brightness * 0.7, 0, Math.PI * 2);
      context.fill();
    }
  }

  draw(time: number, zoom: number, pointer: { x: number; y: number }): void {
    // The sky barely scales with the camera, which reads as great distance.
    const scale = 1 + 0.035 * Math.log(zoom);
    // Whole device pixels only: a layer resting between them is resampled and looks soft.
    const snap = (value: number) => Math.round(value * this.pixelRatio) / this.pixelRatio;
    const slide = (canvas: HTMLCanvasElement, depth: number) => {
      const x = snap(-pointer.x * depth);
      const y = snap(-pointer.y * depth * 0.7);
      canvas.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale.toFixed(4)})`;
    };
    slide(this.layers.deep, PARALLAX.deep);
    slide(this.layers.bright.canvas as HTMLCanvasElement, PARALLAX.bright);
    if (this.frame++ % FRAMES_PER_TWINKLE === 0) this.paintBright(time);
  }

  private paintBright(time: number): void {
    const context = this.layers.bright;
    const { width, height } = this.viewport;
    context.clearRect(0, 0, width + SKY_MARGIN * 2, height + SKY_MARGIN * 2);
    for (const { x: starX, y: starY, brightness, color, phase, speed } of this.twinklers) {
      const x = starX + SKY_MARGIN;
      const y = starY + SKY_MARGIN;
      const twinkle = 0.82 + 0.18 * Math.sin(time * speed + phase);
      if (brightness > HALO_THRESHOLD) {
        const halo = 2 + brightness * 3.5;
        const gradient = context.createRadialGradient(x, y, 0, x, y, halo);
        gradient.addColorStop(0, `rgba(${color},${0.28 * twinkle})`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        context.fillStyle = gradient;
        context.fillRect(x - halo, y - halo, halo * 2, halo * 2);
      }
      context.fillStyle = `rgba(${color},${0.95 * twinkle})`;
      context.beginPath();
      context.arc(x, y, 0.45 + brightness * 0.75, 0, Math.PI * 2);
      context.fill();
    }
  }
}
