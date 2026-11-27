// Three artificial suns light the night side of the desert planet. They chase one another
// along a figure eight, after the best known periodic solution of the three-body problem.

// Lengths are in planet radii.
export const CORE_SIZE = 0.04;
export const RING_SIZE = 0.095;
export const HALO_SIZE = 0.13;
// From the planet to the crossing point of the eight.
const DISTANCE = 1.75;
// Half the width of the eight, across the direction of the star.
const HALF_WIDTH = 0.75;
const ASPECT = 0.9;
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
