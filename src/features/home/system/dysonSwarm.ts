import { createRandom } from '@/math/random';

// One collector of the swarm, on its own inclined circular orbit around the star.
export interface Collector {
  // Orbit radius as a fraction of the system scale.
  radius: number;
  // Rotation of the orbit's ellipse on screen.
  tilt: number;
  // How open the ellipse is: the sine of the angle the orbit is viewed from.
  squash: number;
  phase: number;
  // Radians per second.
  speed: number;
  // Edge length in pixels at overview zoom.
  size: number;
  // Offsets the moment the panel catches the light.
  glintPhase: number;
}

const PLANES = 26;
const PER_PLANE = 34;
const INNER = 0.11;
// Radius of the widest collector orbit, as a fraction of the system scale.
export const OUTER = 0.3;
export const SWARM_SIZE = PLANES * PER_PLANE;

// Two truss rings that anchor the swarm. Radii are fractions of the system scale; `gap` is
// the arc still under construction, in radians.
export const TRUSSES = [
  { name: '內環', radius: 0.19, tilt: -0.62, squash: 0.26, gap: 0.55, speed: 0.018 },
  { name: '外環', radius: 0.25, tilt: 0.34, squash: 0.19, gap: 0.8, speed: -0.011 },
] as const;

export function builtShare(gap: number): number {
  return 1 - gap / (Math.PI * 2);
}

// Collectors share a few dozen orbital planes, as a swarm built in stages would.
export function createSwarm(seed = 4217): Collector[] {
  const random = createRandom(seed);
  const collectors: Collector[] = [];
  for (let plane = 0; plane < PLANES; plane++) {
    const tilt = (random() - 0.5) * 1.9;
    const squash = 0.12 + random() * 0.42;
    const base = INNER + random() * (OUTER - INNER);
    for (let i = 0; i < PER_PLANE; i++) {
      const radius = base * (0.97 + random() * 0.06);
      collectors.push({
        radius,
        tilt,
        squash,
        phase: (i / PER_PLANE) * Math.PI * 2 + random() * 0.15,
        // Kepler: inner panels lap the outer ones.
        speed: 0.012 / radius ** 1.5,
        size: 0.7 + random() ** 3 * 1.1,
        glintPhase: random() * Math.PI * 2,
      });
    }
  }
  return collectors;
}

// Position relative to the star, in units of the orbit radius, and whether it is in front.
export function collectorPoint(
  { tilt, squash, phase, speed }: Collector,
  time: number,
): { x: number; y: number; front: boolean; angle: number } {
  const angle = phase + time * speed;
  const ex = Math.cos(angle);
  const ey = Math.sin(angle) * squash;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return { x: ex * cos - ey * sin, y: ex * sin + ey * cos, front: Math.sin(angle) > 0, angle };
}
