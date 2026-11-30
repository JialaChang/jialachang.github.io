import { createFbm, smoothstep } from '@/math/noise';
import { createRandom } from '@/math/random';

const TAU = Math.PI * 2;
const ANGLE_SAMPLES = 1024;

// Reach of each image, in star radii. The inner one is dense enough to keep the limb sharp
// in the close-up; the outer one is soft enough to be stretched.
export const CORONA_REACH = 3;
export const GLOW_REACH = 9;
const CORONA_SIZE = 512;
// Dense enough for the streamers to stay smooth when the star fills the screen.
const GLOW_SIZE = 384;
// Prominences need the finest detail, so their image only just clears the tallest of them.
export const PROMINENCE_REACH = 1.45;
const PROMINENCE_SIZE = 512;
const STREAMERS = 6;

// A K-type star: pale gold where the light hugs the limb, deepening to orange further out.
const LIMB: readonly number[] = [255, 222, 170];
const HALO: readonly number[] = [255, 168, 96];
const TAIL: readonly number[] = [255, 132, 70];
// Prominences shine in the star's own light, as on the three-body page, paling where the
// plasma is densest.
const PLASMA: readonly number[] = [255, 176, 108];
const PLASMA_CORE: readonly number[] = [255, 232, 196];

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

// The light at `radius` star radii from the centre, before rays and prominences: a bright
// band hugging the limb, a halo and a long faint tail. `ray` brightens or dims the halo.
export function coronaLight(radius: number, ray: number, reach: number) {
  const height = Math.max(0, radius - 0.98);
  const hug = 0.7 * Math.exp(-height * 9);
  const halo = 0.3 * Math.exp(-height * 2) * (0.6 + 0.8 * ray);
  const tail = 0.12 * Math.exp(-height * 0.8) * (0.85 + 0.3 * ray);
  // Reaches zero before the edge of the image, so no square shows.
  const fade = 1 - smoothstep(reach * 0.55, reach, radius);
  return { hug: hug * fade, halo: halo * fade, tail: tail * fade };
}

export interface Streamer {
  // Where its base sits on the limb, in radians.
  angle: number;
  // Half-width of the base, in radians.
  width: number;
  // Distance over which it fades, in star radii.
  length: number;
  // How far it bends sideways by the time it is far from the star, in radians.
  bend: number;
  brightness: number;
}

// Helmet streamers, as a total eclipse shows them: a broad bulb over the limb that narrows
// into a long, slightly curved ray. Light per unit, before the fade at the image's edge.
export function streamerLight(radius: number, angle: number, streamers: readonly Streamer[]) {
  if (radius < 1) return 0;
  let light = 0;
  for (const streamer of streamers) {
    const centre = streamer.angle + streamer.bend * (1 - 1 / radius);
    const across = Math.atan2(Math.sin(angle - centre), Math.cos(angle - centre));
    const width = streamer.width * (0.4 + 0.6 / radius ** 1.4);
    const profile = Math.exp(-((across / width) ** 2));
    light += streamer.brightness * profile * Math.exp(-(radius - 1) / streamer.length);
  }
  return light;
}

export function createStreamers(seed: number): Streamer[] {
  const random = createRandom(seed);
  return Array.from({ length: STREAMERS }, (_, index) => ({
    // Spread round the star, but unevenly, as the magnetic field leaves them.
    angle: ((index + random() * 0.6) / STREAMERS) * TAU,
    width: 0.26 + 0.22 * random(),
    length: 1.1 + 1.5 * random(),
    bend: (random() - 0.5) * 0.9,
    brightness: 0.07 + 0.09 * random(),
  }));
}

// Uneven brightness around the star, which gives the corona its rays. Sampled on a circle,
// so the ends meet.
function createRays(seed: number, frequency: number): (angle: number) => number {
  const noise = createFbm(seed);
  const samples = Float32Array.from({ length: ANGLE_SAMPLES }, (_, i) => {
    const angle = (i / ANGLE_SAMPLES) * TAU;
    const value = noise(Math.cos(angle) * frequency, Math.sin(angle) * frequency, 0, 4);
    return smoothstep(0.32, 0.78, value);
  });
  return (angle) => {
    const turn = (angle / TAU + 1) % 1;
    return samples[Math.floor(turn * ANGLE_SAMPLES) % ANGLE_SAMPLES]!;
  };
}

// Fills a square image pixel by pixel, with coordinates in star radii from -reach to reach.
// Light goes in the alpha channel, since the canvas is clear over the sky behind it.
function paint(
  size: number,
  reach: number,
  seed: number,
  shade: (x: number, y: number) => readonly [number, number, number, number],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const image = context.createImageData(size, size);
  const random = createRandom(seed);
  const half = size / 2;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const [red, green, blue, light] = shade(
        ((column + 0.5 - half) / half) * reach,
        ((row + 0.5 - half) / half) * reach,
      );
      // Noise below one step hides the rings of so gentle a gradient.
      const alpha = Math.min(255, light * 255 + random() - 0.5);
      if (alpha <= 0) continue;
      image.data.set([red, green, blue, alpha], (row * size + column) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

// Colour weighted by how much each part contributes.
function blend(hug: number, halo: number, tail: number, extra = 0) {
  const total = hug + halo + tail + extra;
  if (total <= 0) return [0, 0, 0, 0] as const;
  const channel = (i: number) =>
    (LIMB[i]! * (hug + extra) + HALO[i]! * halo + TAIL[i]! * tail) / total;
  return [channel(0), channel(1), channel(2), Math.min(1, total)] as const;
}

// The light close round the star, with its rays.
export function createCorona(seed: number): HTMLCanvasElement {
  const rays = createRays(seed, 9);
  return paint(CORONA_SIZE, CORONA_REACH, seed + 2, (x, y) => {
    const radius = Math.hypot(x, y);
    // The photosphere covers the middle.
    if (radius < 0.9) return [0, 0, 0, 0];
    const { hug, halo, tail } = coronaLight(radius, rays(Math.atan2(y, x)), CORONA_REACH);
    return blend(hug, halo, tail * 0.4);
  });
}

// The wide glow the corona fades into, with the long streamers and broad, faint rays.
export function createGlow(seed: number): HTMLCanvasElement {
  const rays = createRays(seed, 4);
  // Fine striations along the streamers, so they read as strands of plasma.
  const strands = createRays(seed + 5, 40);
  const streamers = createStreamers(seed + 7);
  return paint(GLOW_SIZE, GLOW_REACH, seed + 2, (x, y) => {
    const radius = Math.hypot(x, y);
    if (radius < 0.9) return [0, 0, 0, 0];
    const angle = Math.atan2(y, x);
    const { halo, tail } = coronaLight(radius, rays(angle), GLOW_REACH);
    const fade = 1 - smoothstep(GLOW_REACH * 0.55, GLOW_REACH, radius);
    const streamer = streamerLight(radius, angle, streamers) * (0.55 + 0.7 * strands(angle)) * fade;
    // The inner image carries the light near the limb.
    const outer = smoothstep(1, 2.2, radius);
    return blend(0, halo * 0.5 * outer, tail * mix(0.8, 1.4, outer), streamer);
  });
}

export interface Prominence {
  // An arch of plasma held up by the magnetic field, or a hedgerow of flame-like strands.
  kind: 'loop' | 'hedgerow';
  // Where it stands on the limb, in radians.
  angle: number;
  // Half its span along the limb and its height, in star radii.
  width: number;
  height: number;
}

// How bright a prominence is at `radius` star radii and `angle`. `clump` is noise in [0, 1]
// for the point, which breaks the plasma into knots and strands.
export function prominenceLight(
  radius: number,
  angle: number,
  prominence: Prominence,
  clump: (u: number, v: number) => number,
): number {
  const lift = radius - 1;
  const { width, height } = prominence;
  if (lift < -0.03 || lift > height * 1.5) return 0;
  // Along the limb, in star radii, measured from the prominence's middle.
  const u = Math.atan2(Math.sin(angle - prominence.angle), Math.cos(angle - prominence.angle));
  if (Math.abs(u) > width * 1.4) return 0;
  const v = Math.max(lift, 0);

  if (prominence.kind === 'loop') {
    // Distance to the arch, and to a second, wider strand twisted round it.
    let light = 0;
    for (const [scale, strength] of [
      [1, 1],
      [1.14, 0.55],
    ] as const) {
      const a = width * scale;
      const b = height * scale;
      const e = Math.hypot(u / a, v / b);
      const gradient = Math.hypot(u / (a * a), v / (b * b)) / Math.max(e, 1e-4);
      const distance = Math.abs(e - 1) / Math.max(gradient, 1e-4);
      const thickness = 0.012 + 0.012 * clump(u * 9, v * 9);
      light += strength * Math.exp(-((distance / thickness) ** 2));
    }
    return light * (0.35 + 0.9 * clump(u * 30, v * 30));
  }

  // Strands rising from the limb to a ragged top. They have to stand out above the bright
  // band of corona at the limb, so they keep their strength to near the top.
  const top = height * (0.45 + 0.75 * clump(u * 12, 0));
  const edge = 1 - smoothstep(width * 0.6, width * 1.4, Math.abs(u));
  const strands = smoothstep(0.3, 0.7, clump(u * 70, v * 5));
  const body = 1 - smoothstep(top * 0.55, top, v);
  return edge * body * (0.2 + 0.8 * strands) * 1.6;
}

export function createProminences(seed: number): Prominence[] {
  const random = createRandom(seed);
  const kinds = ['loop', 'hedgerow', 'loop', 'hedgerow', 'loop', 'hedgerow', 'hedgerow'] as const;
  return kinds.map((kind, index) => ({
    kind,
    angle: ((index + 0.2 + random() * 0.6) / kinds.length) * TAU,
    width: kind === 'loop' ? 0.08 + 0.1 * random() : 0.07 + 0.08 * random(),
    height: kind === 'loop' ? 0.1 + 0.18 * random() : 0.1 + 0.1 * random(),
  }));
}

// Prominences over the limb. Turned with the surface, since they are rooted in it.
export function createProminenceImage(seed: number): HTMLCanvasElement {
  const noise = createFbm(seed);
  const prominences = createProminences(seed + 1);
  return paint(PROMINENCE_SIZE, PROMINENCE_REACH, seed + 2, (x, y) => {
    const radius = Math.hypot(x, y);
    if (radius < 0.96) return [0, 0, 0, 0];
    const angle = Math.atan2(y, x);
    // Sampled in the plane, so the knots do not repeat round the star.
    const clump = (u: number, v: number) => noise(x * 4 + u, y * 4 + v, 0, 3);
    let light = 0;
    for (const prominence of prominences)
      light += prominenceLight(radius, angle, prominence, clump);
    if (light <= 0) return [0, 0, 0, 0];
    const core = smoothstep(0.6, 1.4, light);
    const colour = (i: number) => mix(PLASMA[i]!, PLASMA_CORE[i]!, core);
    return [colour(0), colour(1), colour(2), Math.min(1, light * 0.85)];
  });
}
