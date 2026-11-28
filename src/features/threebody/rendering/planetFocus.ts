import { Vector3 } from 'three';
import { smoothstep } from '@/math/noise';
import type { Body } from '../simulation/physics';

// Share of the way from its sun to the planet that the camera looks.
const ORBIT_SHARE = 0.25;
// Distances from the suns over which the camera goes over to the planet itself.
const LEAVING = { from: 0.6, to: 1.3 };

const anchor = new Vector3();

// Where to look when following the planet. It circles its sun every couple of seconds, so
// centring on it exactly would swing that sun round the screen. The view holds close to
// the sun instead, and moves over to the planet as it strays. Suns count by the fourth
// power of their nearness, which picks out the one being orbited without ever jumping.
export function planetFocus(planet: Vector3, stars: readonly Body[], out = new Vector3()): Vector3 {
  anchor.set(0, 0, 0);
  let total = 0;
  for (const { mass, position } of stars) {
    const pull = (mass / Math.max(position.distanceToSquared(planet), 1e-4)) ** 2;
    anchor.addScaledVector(position, pull);
    total += pull;
  }
  anchor.divideScalar(total);
  const strayed = smoothstep(LEAVING.from, LEAVING.to, anchor.distanceTo(planet));
  return out.lerpVectors(anchor, planet, ORBIT_SHARE + (1 - ORBIT_SHARE) * strayed);
}
