import type { PlanetKind } from './starSystem';

// A flat ring in a planet's equatorial plane. Lengths are in planet radii.
export interface Ring {
  radius: number;
  width: number;
  // How flat the circle appears: the sine of the angle it is viewed from.
  squash: number;
  // Rotation on screen, in radians.
  tilt: number;
  // Number of separate arcs, or zero for a continuous band.
  segments: number;
  // Share of each segment that is solid.
  fill: number;
  // Radians per second.
  turnRate: number;
}

// Shared by the drawing of each structure and the shader that casts its shadow.
export const RINGS: Partial<Record<PlanetKind, Ring>> = {
  ocean: {
    radius: 1.66,
    width: 0.13,
    squash: 0.22,
    tilt: -0.2,
    segments: 0,
    fill: 1,
    turnRate: 0,
  },
  rust: {
    radius: 1.62,
    width: 0.19,
    squash: 0.28,
    tilt: 0.14,
    segments: 8,
    fill: 0.68,
    turnRate: 0.03,
  },
};

// Screen-aligned: x points right, y down and z toward the viewer.
export type Vec3 = [number, number, number];

export function ringPoint3({ squash, tilt }: Ring, angle: number, radius: number): Vec3 {
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius * squash;
  const z = Math.sin(angle) * radius * Math.sqrt(1 - squash ** 2);
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return [x * cos - y * sin, x * sin + y * cos, z];
}

export function ringNormal({ squash, tilt }: Ring): Vec3 {
  const lean = Math.sqrt(1 - squash ** 2);
  return [lean * Math.sin(tilt), -lean * Math.cos(tilt), squash];
}
