// Three artificial suns light the night side of the desert planet. They chase one another
// along a figure eight, after the best known periodic solution of the three-body problem.

// Lengths are in planet radii.
export const CORE_SIZE = 0.04;
export const RING_SIZE = 0.095;
export const HALO_SIZE = 0.13;
// From the planet to the crossing point of the eight.
const DISTANCE = 1.6;
// Half the width of the eight, across the direction of the star.
const HALF_WIDTH = 0.92;
const ASPECT = 0.8;
// Radians per second.
const SPEED = 0.45;

export interface Offset {
  // From the planet's centre, on screen.
  x: number;
  y: number;
}

// A point of the eight. `light` is the screen angle from the planet towards the star.
export function eightPoint(phase: number, light: number): Offset {
  const awayX = -Math.cos(light);
  const awayY = -Math.sin(light);
  const across = Math.sin(phase) * HALF_WIDTH;
  const away = DISTANCE + Math.sin(phase) * Math.cos(phase) * HALF_WIDTH * ASPECT;
  return { x: awayX * away - awayY * across, y: awayY * away + awayX * across };
}

export function artificialSunPositions(time: number, light: number): Offset[] {
  return [0, 1, 2].map((index) => eightPoint(time * SPEED + (index * Math.PI * 2) / 3, light));
}

// The suns in space, in planet radii, with z towards the viewer. The eight is drawn flat on
// screen, so each sun is given part of the depth of the direction away from the star: where
// the star lights the face we see, the suns hang a little behind the planet.
export function artificialSunLamps(
  time: number,
  light: number,
  lightDepth: number,
): [number, number, number][] {
  const flat = Math.sqrt(1 - lightDepth * lightDepth);
  // Half the true depth: the suns are meant to light the night side we see, not only graze
  // its edge.
  const slope = (-0.5 * lightDepth) / Math.max(flat, 0.2);
  return artificialSunPositions(time, light).map(({ x, y }) => {
    const away = -(x * Math.cos(light) + y * Math.sin(light));
    return [x, y, away * slope];
  });
}
