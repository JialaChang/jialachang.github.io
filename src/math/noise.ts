import { createRandom } from './random';

export type Fbm = (x: number, y: number, z: number, octaves: number) => number;

export function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// Fractal value noise in [0, 1]. It is three dimensional so planet surfaces can be
// sampled on the sphere itself, with no seam and no pinching at the poles.
export function createFbm(seed: number): Fbm {
  const random = createRandom(seed);
  const permutation = Array.from({ length: 256 }, (_, index) => index);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [permutation[i], permutation[j]] = [permutation[j]!, permutation[i]!];
  }
  const table = Uint8Array.from({ length: 512 }, (_, index) => permutation[index & 255]!);
  const values = Float32Array.from({ length: 256 }, random);
  const lattice = (x: number, y: number, z: number) =>
    values[table[table[table[x & 255]! + (y & 255)]! + (z & 255)]!]!;
  const ease = (t: number) => t * t * (3 - 2 * t);

  function noise(x: number, y: number, z: number): number {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const z0 = Math.floor(z);
    const sx = ease(x - x0);
    const sy = ease(y - y0);
    const sz = ease(z - z0);
    const face = (depth: number) =>
      mix(
        mix(lattice(x0, y0, depth), lattice(x0 + 1, y0, depth), sx),
        mix(lattice(x0, y0 + 1, depth), lattice(x0 + 1, y0 + 1, depth), sx),
        sy,
      );
    return mix(face(z0), face(z0 + 1), sz);
  }

  return (x, y, z, octaves) => {
    let sum = 0;
    let total = 0;
    let amplitude = 0.5;
    let frequency = 1;
    for (let octave = 0; octave < octaves; octave++) {
      sum += amplitude * noise(x * frequency, y * frequency, z * frequency);
      total += amplitude;
      amplitude *= 0.5;
      frequency *= 2.03;
    }
    return sum / total;
  };
}
