import { CanvasTexture, SRGBColorSpace } from 'three';
import { createFbm, smoothstep } from '@/math/noise';
import { createRandom } from '@/math/random';
import type { StarMeta } from '../data/stars';

// Painted on the main thread while the page opens, so no larger than a close-up needs.
const SURFACE_SIZE = 384;
const CORONA_SIZE = 256;
const GLARE_SIZE = 128;
// Reach of the corona image, in star radii.
export const CORONA_REACH = 4;
const ANGLE_SAMPLES = 1024;
const PROMINENCES = 5;

function createCanvas(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas context is unavailable');
  return { canvas, context };
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// Fills a square image pixel by pixel. Coordinates run from -reach to reach.
function paint(
  size: number,
  reach: number,
  shade: (x: number, y: number, pixel: Uint8ClampedArray) => void,
): CanvasTexture {
  const { canvas, context } = createCanvas(size);
  const image = context.createImageData(size, size);
  const half = size / 2;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const offset = (row * size + column) * 4;
      shade(
        ((column + 0.5 - half) / half) * reach,
        ((row + 0.5 - half) / half) * reach,
        image.data.subarray(offset, offset + 4),
      );
    }
  }
  context.putImageData(image, 0, 0);
  return toTexture(canvas);
}

// A finely churning surface on a disc, saturated almost to the edge like a filtered
// photograph of the Sun. Painted once, so it costs no more than any other image afterwards.
export function createPhotosphere({ surface, spots }: StarMeta, seed: number): CanvasTexture {
  const noise = createFbm(seed);
  const { lane, cell } = surface;

  return paint(SURFACE_SIZE, 1, (x, y, pixel) => {
    const distance = Math.hypot(x, y);
    if (distance >= 1) return;
    // The height of the sphere above the disc, so the pattern foreshortens at the edge.
    const z = Math.sqrt(1 - distance * distance);
    // Bending the sample point with coarser noise draws the granules into swirls.
    const swirl = noise(x * 5, y * 5, z * 5, 2) - 0.5;
    const fine = noise(x * 34 + swirl * 9, y * 34 - swirl * 9, z * 34, 2);
    const broad = noise(x * 8 + swirl * 3, y * 8, z * 8 + swirl * 3, 3);
    const heat = smoothstep(0.22, 0.8, 0.62 * fine + 0.38 * broad);

    const spot = smoothstep(0.66, 0.8, noise(x * 2.6 + 7, y * 2.6, z * 2.6, 4));
    // Bright patches show best near the limb.
    const facula =
      smoothstep(0.64, 0.82, noise(x * 6 + 31, y * 6, z * 6, 4)) * (1 - smoothstep(0.4, 0.9, z));

    // Only gentle limb darkening: a bright or pale rim would read as glass.
    const shade = 0.7 + 0.3 * Math.sqrt(z);
    for (let channel = 0; channel < 3; channel++) {
      // Green and blue fade faster toward the limb, which reddens it.
      const reddening = 1 - channel * 0.12 * (1 - z);
      // Spots lose green and blue first, so they stay warm instead of turning grey.
      const spotted = 1 - spots * spot * (0.7 + channel * 0.4);
      const base = mix(lane[channel]!, cell[channel]!, heat) * shade * reddening * spotted;
      pixel[channel] = mix(base, 255, facula * (0.75 - channel * 0.15));
    }
    // The last few pixels dissolve into the corona.
    pixel[3] = 255 * (1 - smoothstep(0.965, 1, distance));
  });
}

// Uneven brightness around the star, which gives the corona its soft rays.
function createRays(seed: number): Float32Array {
  const noise = createFbm(seed);
  return Float32Array.from({ length: ANGLE_SAMPLES }, (_, i) => {
    const angle = (i / ANGLE_SAMPLES) * Math.PI * 2;
    // Sampled on a circle, so the ends meet.
    return smoothstep(0.35, 0.75, noise(Math.cos(angle) * 8, Math.sin(angle) * 8, 0, 4));
  });
}

// The light hugging a star, in its own colour, with a few loops of plasma over the limb.
// Opaque black adds nothing when blended additively.
export function createCorona({ surface, luminance }: StarMeta, seed: number): CanvasTexture {
  const random = createRandom(seed);
  const rays = createRays(seed);
  const flicker = createFbm(seed + 1);
  const loops = Array.from({ length: PROMINENCES }, () => ({
    angle: random() * Math.PI * 2 - Math.PI,
    width: 0.07 + 0.13 * random(),
    height: 0.06 + 0.14 * random(),
  }));
  const { glow } = surface;

  return paint(CORONA_SIZE, CORONA_REACH, (x, y, pixel) => {
    const radius = Math.hypot(x, y);
    const height = Math.max(0, radius - 0.98);
    const angle = Math.atan2(y, x);
    const turn = angle / (Math.PI * 2) + 0.5;
    const ray = rays[Math.floor(turn * ANGLE_SAMPLES) % ANGLE_SAMPLES]!;

    const hug = 0.6 * Math.exp(-height * 8);
    const halo = 0.24 * Math.exp(-height * 2.4) * (0.75 + 0.5 * ray);
    const tail = 0.07 * Math.exp(-height * 0.9);

    let plasma = 0;
    if (height < 0.3) {
      for (const loop of loops) {
        const across = Math.atan2(Math.sin(angle - loop.angle), Math.cos(angle - loop.angle));
        const along = across / loop.width;
        if (Math.abs(along) >= 1) continue;
        const arch = loop.height * Math.sqrt(1 - along * along);
        const broken = flicker(x * 14, y * 14, 0, 3);
        plasma += Math.exp(-Math.abs(height - arch * (0.7 + 0.6 * broken)) * 38) * broken;
      }
    }

    // Reaches zero before the edge of the image, so no square shows.
    const fade = 1 - smoothstep(CORONA_REACH * 0.5, CORONA_REACH, radius);
    const light = ((hug + halo + tail) * luminance + plasma * 0.6) * fade;
    // Noise below one step of colour hides the rings of so gentle a gradient.
    const grain = random() - 0.5;
    for (let channel = 0; channel < 3; channel++) {
      pixel[channel] = glow[channel]! * light + grain;
    }
    pixel[3] = 255;
  });
}

// The overexposed bloom that swallows a distant star: nearly white at the heart, turning to
// the star's colour as it thins.
export function createGlare({ surface }: StarMeta, seed: number): CanvasTexture {
  const random = createRandom(seed);
  const { cell, glow } = surface;

  return paint(GLARE_SIZE, 1, (x, y, pixel) => {
    const radius = Math.hypot(x, y);
    const heart = Math.exp(-((radius / 0.16) ** 2));
    const light =
      (0.75 * heart + 0.22 * Math.exp(-((radius / 0.34) ** 2)) + 0.08 * Math.exp(-radius * 4)) *
      (1 - smoothstep(0.6, 1, radius));
    const grain = random() - 0.5;
    for (let channel = 0; channel < 3; channel++) {
      const hot = mix(cell[channel]!, 255, 0.5);
      pixel[channel] = mix(glow[channel]!, hot, heart) * light + grain;
    }
    pixel[3] = 255;
  });
}
