import { Vector3 } from 'three';
import { GRAVITY, SOFTENING, type Body } from './physics';

const offset = new Vector3();

// A planet is far too light to disturb the stars, so it feels their pull and exerts none.
export function accelerateTestBody(planet: Body, stars: readonly Body[]): void {
  planet.acceleration.set(0, 0, 0);
  for (const star of stars) {
    offset.subVectors(star.position, planet.position);
    const inverseCube = 1 / Math.pow(offset.lengthSq() + SOFTENING * SOFTENING, 1.5);
    planet.acceleration.addScaledVector(offset, GRAVITY * star.mass * inverseCube);
  }
}
