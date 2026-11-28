import { Vector3, type PerspectiveCamera } from 'three';

// How close the camera comes to a star it starts following.
export const FOLLOW_DISTANCE = 1;
// Share of the remaining way covered per second, as an exponential rate.
const EASE_RATE = 4;
// Closer than this the view counts as arrived.
const SETTLED = 0.002;

const ORIGIN = new Vector3();
const heading = new Vector3();
const arm = new Vector3();

// Keeps the camera's orbit centred on one star, or eases it back to the system's centre.
export class CameraFollow {
  private followed: number | null = null;
  // How far the orbit centre still trails the point it is heading for.
  private readonly lag = new Vector3();
  private retargeting = false;
  private travelling = false;
  private distanceGoal: number | null = null;
  private homeDistance = 0;

  get isFollowing(): boolean {
    return this.followed !== null;
  }

  follow(
    index: number | null,
    camera: PerspectiveCamera,
    centre: Vector3,
    closeness = FOLLOW_DISTANCE,
  ): void {
    if (index === this.followed) return;
    const distance = camera.position.distanceTo(centre);
    const starting = this.followed === null;
    if (starting) this.homeDistance = distance;
    // Coming from the overview never pulls away; between targets each gets its own distance.
    const close = starting ? Math.min(distance, closeness) : closeness;
    this.distanceGoal = index === null ? this.homeDistance : close;
    this.followed = index;
    this.retargeting = true;
    this.travelling = true;
  }

  // The viewer has taken hold of the camera, so stop zooming for them.
  releaseZoom(): void {
    this.distanceGoal = null;
  }

  reset(): void {
    this.followed = null;
    this.distanceGoal = null;
    this.retargeting = false;
    this.travelling = false;
  }

  // Moves the camera along with the orbit centre, which keeps the viewer's angle on it.
  update(
    camera: PerspectiveCamera,
    centre: Vector3,
    positions: readonly Vector3[],
    seconds: number,
    instant: boolean,
  ): void {
    if (!this.travelling) return;
    const goal = this.followed === null ? ORIGIN : (positions[this.followed] ?? ORIGIN);
    if (this.retargeting) {
      this.lag.subVectors(centre, goal);
      this.retargeting = false;
    }
    const remaining = instant ? 0 : Math.exp(-EASE_RATE * seconds);
    this.lag.multiplyScalar(remaining);
    if (this.lag.length() < SETTLED) this.lag.set(0, 0, 0);

    // The lag shrinks while the goal itself is tracked exactly, so a fast star never escapes.
    heading.addVectors(goal, this.lag);
    arm.subVectors(camera.position, centre);
    if (this.distanceGoal !== null) {
      const distance = this.distanceGoal + (arm.length() - this.distanceGoal) * remaining;
      arm.setLength(distance);
      if (Math.abs(distance - this.distanceGoal) < SETTLED) this.distanceGoal = null;
    }
    centre.copy(heading);
    camera.position.addVectors(centre, arm);

    // Once back at the centre the viewer is free to pan again.
    if (this.followed === null && this.distanceGoal === null && this.lag.lengthSq() === 0) {
      this.travelling = false;
    }
  }
}
