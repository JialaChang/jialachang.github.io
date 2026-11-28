import { Vector3 } from 'three';
import type { Random } from '@/math/random';
import { GRAVITY, type BodyState, type Vec3 } from './physics';
import type { Universe } from './world';

const MASS_RANGE = [0.85, 1.15] as const;
// Wide enough apart that a planet gets years of calm between close passes.
const STAR_SPREAD = 2.2;
const MIN_STAR_GAP = 1.5;
// Kinetic over potential energy. Below one the system is bound.
const VIRIAL_RANGE = [0.45, 0.65] as const;
const PLANET_ORBIT = [0.3, 0.42] as const;

const between = (random: Random, [low, high]: readonly [number, number]) =>
  low + (high - low) * random();

function randomInBall(random: Random, radius: number): Vector3 {
  const point = new Vector3();
  do {
    point.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1);
  } while (point.lengthSq() > 1);
  return point.multiplyScalar(radius);
}

const toState = (mass: number, position: Vector3, velocity: Vector3): BodyState => ({
  mass,
  pos: position.toArray() as Vec3,
  vel: velocity.toArray() as Vec3,
});

// A planet on a circular orbit around one of the stars, in a random plane.
export function orbitingPlanet(random: Random, host: BodyState): BodyState {
  const radius = between(random, PLANET_ORBIT);
  const out = randomInBall(random, 1).normalize();
  const along = randomInBall(random, 1).cross(out).normalize();
  const speed = Math.sqrt((GRAVITY * host.mass) / radius);
  return toState(
    0,
    new Vector3(...host.pos).addScaledVector(out, radius),
    new Vector3(...host.vel).addScaledVector(along, speed),
  );
}

// Three stars bound to one another, with the planet circling one of them.
export function randomUniverse(random: Random): Universe {
  const masses = [0, 1, 2].map(() => between(random, MASS_RANGE));
  // The heaviest star takes the first name, as it does in the opening arrangement.
  masses.sort((a, b) => b - a);

  const positions: Vector3[] = [];
  while (positions.length < 3) {
    const candidate = randomInBall(random, STAR_SPREAD);
    // Flattened, since a disc of stars reads far better than a ball.
    candidate.z *= 0.4;
    if (positions.every((other) => other.distanceTo(candidate) > MIN_STAR_GAP)) {
      positions.push(candidate);
    }
  }

  const velocities = masses.map(() => randomInBall(random, 1));
  const total = masses.reduce((sum, mass) => sum + mass, 0);
  const drift = velocities
    .reduce((sum, velocity, i) => sum.addScaledVector(velocity, masses[i]!), new Vector3())
    .divideScalar(total);
  velocities.forEach((velocity) => velocity.sub(drift));

  // Scaled so that the system has the wanted share of motion against gravity.
  let potential = 0;
  let kinetic = 0;
  masses.forEach((mass, i) => {
    kinetic += (mass * velocities[i]!.lengthSq()) / 2;
    for (let j = i + 1; j < masses.length; j++) {
      potential += (GRAVITY * mass * masses[j]!) / positions[i]!.distanceTo(positions[j]!);
    }
  });
  const scale = Math.sqrt((between(random, VIRIAL_RANGE) * potential) / kinetic);
  velocities.forEach((velocity) => velocity.multiplyScalar(scale));

  const stars = masses.map((mass, i) => toState(mass, positions[i]!, velocities[i]!));
  const host = stars[Math.floor(random() * stars.length)]!;
  return { stars, planet: orbitingPlanet(random, host) };
}
