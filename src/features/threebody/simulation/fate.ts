import { Vector3 } from 'three';
import { GRAVITY, velocityOf, type Body } from './physics';
import { starRadius } from './starSize';

export type PlanetFate = 'swallowed' | 'torn' | 'ejected';

// Inside this many star radii, tides pull a planet apart.
export const TIDAL_REACH = 1.6;
const EJECTION_DISTANCE = 6;
const STAR_EJECTION_DISTANCE = 8;

const offset = new Vector3();
const velocity = new Vector3();
const starVelocity = new Vector3();
const pairCentre = new Vector3();
const pairVelocity = new Vector3();
const planetVelocity = new Vector3();
const momentum = new Vector3();

// The closest the planet would come to a star if only that star acted on it.
function periapsis(distance: number, speedSquared: number, spin: number, pull: number): number {
  const parameter = (spin * spin) / pull;
  const energy = speedSquared / 2 - pull / distance;
  const eccentricity = Math.sqrt(Math.max(0, 1 + (2 * energy * spin * spin) / (pull * pull)));
  return parameter / (1 + eccentricity);
}

// What has just happened to the planet, if anything. Positions are relative to the stars'
// centre of mass, which stays at the origin.
export function planetFate(planet: Body, stars: readonly Body[]): PlanetFate | null {
  velocityOf(planet, velocity);

  for (const star of stars) {
    const radius = starRadius(star.mass);
    offset.subVectors(planet.position, star.position);
    const distance = offset.length();
    if (distance >= radius * TIDAL_REACH) continue;

    velocityOf(star, starVelocity);
    planetVelocity.subVectors(velocity, starVelocity);
    const spin = momentum.crossVectors(offset, planetVelocity).length();
    // A course that meets the surface ends in the star; a grazing one is torn apart.
    const closest = periapsis(distance, planetVelocity.lengthSq(), spin, GRAVITY * star.mass);
    return distance < radius || closest < radius ? 'swallowed' : 'torn';
  }

  if (planet.position.length() > EJECTION_DISTANCE) {
    let energy = velocity.lengthSq() / 2;
    for (const star of stars) {
      energy -= (GRAVITY * star.mass) / planet.position.distanceTo(star.position);
    }
    if (energy > 0) return 'ejected';
  }
  return null;
}

// The index of a star that is leaving for good while the planet stays with the other two, which
// leaves a system that can be predicted.
export function escapingStar(planet: Body, stars: readonly Body[]): number | null {
  for (const [index, star] of stars.entries()) {
    const others = stars.filter((other) => other !== star);
    let mass = 0;
    pairCentre.set(0, 0, 0);
    pairVelocity.set(0, 0, 0);
    for (const other of others) {
      mass += other.mass;
      pairCentre.addScaledVector(other.position, other.mass);
      pairVelocity.addScaledVector(velocityOf(other, starVelocity), other.mass);
    }
    pairCentre.divideScalar(mass);
    pairVelocity.divideScalar(mass);

    offset.subVectors(star.position, pairCentre);
    const distance = offset.length();
    if (distance < STAR_EJECTION_DISTANCE) continue;
    velocityOf(star, starVelocity).sub(pairVelocity);
    const unbound = starVelocity.lengthSq() / 2 > (GRAVITY * (mass + star.mass)) / distance;
    if (!unbound || offset.dot(starVelocity) <= 0) continue;

    velocityOf(planet, planetVelocity).sub(pairVelocity);
    let energy = planetVelocity.lengthSq() / 2;
    for (const other of others) {
      energy -= (GRAVITY * other.mass) / planet.position.distanceTo(other.position);
    }
    if (energy < 0) return index;
  }
  return null;
}
