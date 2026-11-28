import { Vector3 } from 'three';

export const GRAVITY = 1;
export const TIME_STEP = 0.005;
// Keeps the force finite when two bodies nearly collide.
export const SOFTENING = 1e-6;
// Stars closer than this overlap, and their pull stops growing. Without a limit a single near
// collision is too violent for the step size and flings them off with energy from nowhere.
export const CONTACT_DISTANCE = 0.14;
// Wall-clock seconds represented by one simulation step.
export const STEP_INTERVAL = 1 / 120;

export type Vec3 = [number, number, number];

export interface BodyState {
  mass: number;
  pos: Vec3;
  vel: Vec3;
}

export interface Body {
  mass: number;
  position: Vector3;
  previousPosition: Vector3;
  acceleration: Vector3;
  initialVelocity: Vector3;
}

// Scratch vectors are reused to avoid garbage collection pauses in the frame loop.
const offset = new Vector3();
const pull = new Vector3();
const displacement = new Vector3();
const centerOfMass = new Vector3();

export function resetBody(body: Body, { mass, pos, vel }: BodyState): void {
  body.mass = mass;
  body.position.set(...pos);
  body.initialVelocity.set(...vel);
  // Verlet has no velocity term, so the initial one is encoded as a fictitious previous position.
  body.previousPosition
    .copy(body.position)
    .sub(offset.copy(body.initialVelocity).multiplyScalar(TIME_STEP));
}

export function createBody(state: BodyState): Body {
  const body: Body = {
    mass: 0,
    position: new Vector3(),
    previousPosition: new Vector3(),
    acceleration: new Vector3(),
    initialVelocity: new Vector3(),
  };
  resetBody(body, state);
  return body;
}

export function computeAccelerations(bodies: Body[]): void {
  for (const body of bodies) {
    body.acceleration.set(0, 0, 0);
    for (const other of bodies) {
      if (other === body) continue;
      offset.subVectors(other.position, body.position);
      // a = G * m / r^3 * r
      const separation = Math.max(offset.lengthSq(), CONTACT_DISTANCE * CONTACT_DISTANCE);
      const inverseCube = 1 / Math.pow(separation, 1.5);
      pull.copy(offset).multiplyScalar(GRAVITY * other.mass * inverseCube);
      body.acceleration.add(pull);
    }
  }
}

// Position Verlet: x' = x + (x - x_prev) + a * dt^2
export function integrate(body: Body): void {
  displacement.subVectors(body.position, body.previousPosition);
  body.previousPosition.copy(body.position);
  body.position.add(displacement).addScaledVector(body.acceleration, TIME_STEP * TIME_STEP);
}

// Integration error would otherwise make the whole system drift off screen. Passengers are
// carried along without counting toward the centre.
export function recenterOnMass(bodies: Body[], passengers: readonly Body[] = []): void {
  let totalMass = 0;
  centerOfMass.set(0, 0, 0);
  for (const body of bodies) {
    totalMass += body.mass;
    centerOfMass.addScaledVector(body.position, body.mass);
  }
  centerOfMass.divideScalar(totalMass);

  for (const group of [bodies, passengers]) {
    for (const body of group) {
      body.position.sub(centerOfMass);
      body.previousPosition.sub(centerOfMass);
    }
  }
}

export function velocityOf(body: Body, target: Vector3): Vector3 {
  return target.subVectors(body.position, body.previousPosition).divideScalar(TIME_STEP);
}
