import { Vector3, type PerspectiveCamera } from 'three';
import { DEPARTURE_SECONDS } from '../story/civilization';
import { DeparturePath } from './departurePath';
import { Fleet } from './Fleet';
import type { TrailViewport } from './Trail';

// The ships and the planet are far smaller than anything the camera otherwise comes near.
const FILM_RANGE = { near: 0.004, far: 2000 };

// Films a fleet leaving: flies the ships and works the camera until they are gone.
export class Departure {
  readonly fleet: Fleet;
  private path: DeparturePath | null = null;
  private time = 0;
  private readonly look = new Vector3();
  private range = { near: 0.1, far: 10000 };

  constructor(viewport: TrailViewport) {
    this.fleet = new Fleet(viewport);
  }

  // True while the camera is spoken for.
  get filming(): boolean {
    return this.path !== null && this.time < DEPARTURE_SECONDS;
  }

  get started(): boolean {
    return this.path !== null;
  }

  start(
    planet: Vector3,
    stars: readonly Vector3[],
    overview: number,
    camera: PerspectiveCamera,
  ): void {
    this.path = new DeparturePath(planet, stars, overview);
    this.time = 0;
    this.range = { near: camera.near, far: camera.far };
    Object.assign(camera, FILM_RANGE);
    camera.updateProjectionMatrix();
    const nearest = stars.reduce((best, star) =>
      star.distanceToSquared(planet) < best.distanceToSquared(planet) ? star : best,
    );
    this.fleet.launch(this.look.subVectors(nearest, planet));
  }

  // Moves the camera and the ships on. Returns the point looked at once the film is over,
  // for the viewer's controls to take over from, and null until then.
  update(
    seconds: number,
    camera: PerspectiveCamera,
    viewHeight: number,
    still: boolean,
  ): Vector3 | null {
    if (!this.path || !this.filming || seconds <= 0) return null;
    this.time = Math.min(DEPARTURE_SECONDS, this.time + seconds);
    const { eye, look } = this.path.shot(this.time, still);
    camera.position.copy(eye);
    camera.lookAt(look);
    this.look.copy(look);
    const pixelsPerUnit = (viewHeight / 2) * camera.projectionMatrix.elements[5]!;
    this.fleet.update(this.path, this.time, eye, pixelsPerUnit);
    if (this.filming) return null;
    this.restore(camera);
    return this.look;
  }

  clear(camera: PerspectiveCamera): void {
    if (!this.path) return;
    this.restore(camera);
    this.fleet.clear();
    this.path = null;
  }

  private restore(camera: PerspectiveCamera): void {
    Object.assign(camera, this.range);
    camera.updateProjectionMatrix();
  }
}
