import { PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { StarMeta } from '../data/stars';
import {
  STEP_INTERVAL,
  TIME_STEP,
  velocityOf,
  type Body,
  type BodyState,
} from '../simulation/physics';
import { starRadius, starScale } from '../simulation/starSize';
import type { Round } from '../story/round';
import { FixedStepClock } from '../simulation/FixedStepClock';
import { createBackgroundStars } from './backgroundStars';
import { CameraFollow } from './CameraFollow';
import { createDeepSky } from './deepSky';
import { Departure } from './Departure';
import { pickStar } from './pickStar';
import { Planet, PLANET_RADIUS } from './Planet';
import { planetFocus } from './planetFocus';
import { Star } from './Star';
import { StarPointer } from './StarPointer';
import { Trail, type TrailViewport } from './Trail';

export const DEFAULT_TRAIL_SECONDS = 15;
// The planet comes after the three stars wherever bodies are listed by index.
export const PLANET_INDEX = 3;
const PLANET_TRAIL_COLOR = 0x6fa8e8;
// Far enough to take in the planet's sun as well.
const PLANET_FOLLOW_DISTANCE = 1.2;
const CAMERA_DISTANCE = 3.5;
const CAMERA_RANGE = { min: 0.22, max: 80 };
// Until the viewer chooses a zoom, the camera keeps the whole system in view.
// `margin` and `base` allow for the room names take and for bodies nearer the camera than
// the centre; `rate` is how fast it reframes.
const FRAMING = { margin: 1.15, base: 1, min: 2.8, max: 9, rate: 1.2 };
// Sharper screens gain little from more pixels and pay for every one of them.
const MAX_PIXEL_RATIO = 1.5;
// A long stall must not make the star surfaces leap ahead.
const MAX_FRAME_SECONDS = 0.1;
// The camera starts to drift once it has been left alone this long.
const IDLE_BEFORE_ROTATE_MS = 8000;
const AUTO_ROTATE_SPEED = 0.35;

interface StarVisual {
  star: Star;
  trail: Trail;
}

export interface ScreenPoint {
  x: number;
  y: number;
  // Apparent size of the star, in pixels.
  radius: number;
  // How far the star is from the camera, in world units.
  distance: number;
  visible: boolean;
}

export class ThreeBodyScene {
  paused = false;
  // How many seconds of story pass in one real second.
  speed = 1;
  // Stops story time while the stage is hidden.
  held = false;

  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(75, 1, 0.1, 10000);
  private readonly renderer = new WebGLRenderer({ antialias: true });
  private readonly controls: OrbitControls;
  private readonly pointer: StarPointer;
  private readonly background = createBackgroundStars();
  private readonly deepSky = createDeepSky(this.renderer);
  private readonly trailViewport: TrailViewport = {
    resolution: { value: new Vector2() },
    pixelRatio: { value: 1 },
  };
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly projected = new Vector3();
  private readonly cameraFollow = new CameraFollow();
  private interacting = false;
  // Starts idle so the opening view is already drifting.
  private lastInteraction = -Infinity;
  private lastFrameTime: number | null = null;
  private starSeconds = 0;
  private viewHeight = 1;
  private readonly visuals: StarVisual[];
  private readonly planet = new Planet();
  private readonly planetTrail: Trail;
  private readonly velocity = new Vector3();
  private autoFrame = true;
  private readonly departure = new Departure(this.trailViewport);
  // Where the camera looks when it follows the planet.
  private readonly focus = new Vector3();
  private distanceAtStart = 0;
  private maxTrailPoints = DEFAULT_TRAIL_SECONDS / STEP_INTERVAL;
  private frame: number | null = null;
  private readonly clock = new FixedStepClock();

  constructor(
    host: HTMLElement,
    private readonly stars: StarMeta[],
    private round: Round,
    private readonly onFrame: (timestamp: number, seconds: number) => void,
    onPickStar: (index: number | null) => void,
  ) {
    const canvas = this.renderer.domElement;
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.display = 'block';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    host.appendChild(canvas);

    this.camera.position.set(0, 0, CAMERA_DISTANCE);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.minDistance = CAMERA_RANGE.min;
    this.controls.maxDistance = CAMERA_RANGE.max;
    this.controls.autoRotateSpeed = AUTO_ROTATE_SPEED;
    this.controls.addEventListener('start', this.onControlStart);
    this.controls.addEventListener('end', this.onControlEnd);
    this.pointer = new StarPointer(
      canvas,
      (x, y) => pickStar(this.projectBodies(), x, y),
      onPickStar,
    );

    this.visuals = stars.map((meta, i) => this.createVisual(meta, i));
    this.planetTrail = new Trail(PLANET_TRAIL_COLOR, this.maxTrailPoints, this.trailViewport);
    this.scene.background = this.deepSky.texture;
    this.scene.add(
      this.background.points,
      this.planetTrail.mesh,
      this.planet.group,
      this.planet.debris.points,
      this.departure.fleet.group,
    );
    this.resize();
    this.load(round, false);
  }

  start(): void {
    window.addEventListener('resize', this.resize);
    this.frame = requestAnimationFrame(this.animate);
  }

  // Puts another universe on stage, keeping the viewer's angle on it.
  load(round: Round, followPlanet: boolean): void {
    this.round = round;
    this.departure.clear(this.camera);
    this.controls.enabled = true;
    this.visuals.forEach(({ star, trail }, i) => {
      trail.clear();
      star.group.scale.setScalar(starScale(round.world.stars[i]?.mass ?? 1));
    });
    this.planetTrail.clear();
    this.planet.reset();
    planetFocus(round.world.planet.position, round.world.stars, this.focus);
    this.clock.discard();
    this.autoFrame = true;
    this.cameraFollow.reset();
    this.controls.enablePan = true;
    this.controls.target.set(0, 0, 0);
    this.camera.position.setLength(this.framingDistance());
    if (followPlanet) {
      this.follow(PLANET_INDEX);
      this.cameraFollow.update(this.camera, this.controls.target, this.focusPoints(), 0, true);
    }
  }

  // True while a departure is being filmed and the camera takes no orders.
  get filming(): boolean {
    return this.departure.filming;
  }

  // The body under the resting mouse.
  get hovered(): number | null {
    return this.pointer.hovered;
  }

  // Centres the view on a star or the planet, or on the whole system when given null.
  follow(index: number | null): void {
    if (this.filming) return;
    // A narrow screen needs to stand further off to hold the same width.
    const narrow = Math.max(0.6, Math.min(1, this.camera.aspect));
    const closeness = index === PLANET_INDEX ? PLANET_FOLLOW_DISTANCE / narrow : undefined;
    this.cameraFollow.follow(index, this.camera, this.controls.target, closeness);
    // Back in the overview the framing chooses the distance again.
    if (index === null && this.autoFrame) this.cameraFollow.releaseZoom();
    // Panning would only be undone on the next frame.
    this.controls.enablePan = !this.cameraFollow.isFollowing;
  }

  // Current positions paired with the velocities the round was started with.
  snapshot(): BodyState[] {
    return this.round.world.stars.map(({ mass, position, initialVelocity }) => ({
      mass,
      pos: position.toArray(),
      vel: initialVelocity.toArray(),
    }));
  }

  readMotion(): { position: Vector3; velocity: Vector3 }[] {
    return this.round.world.stars.map((body) => ({
      position: body.position.clone(),
      velocity: velocityOf(body, new Vector3()),
    }));
  }

  // The stars and then the planet. Valid after a frame has rendered, which is when onFrame runs.
  projectBodies(): ScreenPoint[] {
    const { clientWidth: width, clientHeight: height } = this.renderer.domElement;
    return this.bodies().map(({ position }, i) => {
      const radius = this.pixelRadius(i, position);
      const { x, y, z } = this.projected.copy(position).project(this.camera);
      return {
        x: ((x + 1) / 2) * width,
        y: ((1 - y) / 2) * height,
        radius,
        distance: this.camera.position.distanceTo(position),
        visible: z < 1 && (i !== PLANET_INDEX || this.planet.present),
      };
    });
  }

  setTrailSeconds(seconds: number): void {
    this.maxTrailPoints = seconds / STEP_INTERVAL;
    this.visuals.forEach(({ trail }) => trail.resize(this.maxTrailPoints));
    this.planetTrail.resize(this.maxTrailPoints);
  }

  dispose(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.resize);

    this.controls.removeEventListener('start', this.onControlStart);
    this.controls.removeEventListener('end', this.onControlEnd);
    this.controls.dispose();
    this.pointer.dispose();
    for (const { star, trail } of this.visuals) {
      star.dispose();
      trail.dispose();
    }
    this.planet.dispose();
    this.planetTrail.dispose();
    this.departure.fleet.dispose();
    this.deepSky.dispose();
    this.background.dispose();
    this.renderer.dispose();
    // Browsers cap live WebGL contexts, so release it now instead of waiting for GC.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private createVisual(meta: StarMeta, index: number): StarVisual {
    const star = new Star(meta, index);
    const trail = new Trail(meta.color, this.maxTrailPoints, this.trailViewport);
    this.scene.add(star.group, trail.mesh);
    return { star, trail };
  }

  private bodies(): Body[] {
    return [...this.round.world.stars, this.round.world.planet];
  }

  // How large a body looks from where the camera is.
  private pixelRadius(index: number, position: Vector3): number {
    const star = this.round.world.stars[index];
    const size = star ? starRadius(star.mass) : PLANET_RADIUS;
    const pixelsPerUnit = (this.viewHeight / 2) * this.camera.projectionMatrix.elements[5]!;
    return (size * pixelsPerUnit) / this.camera.position.distanceTo(position);
  }

  // Far enough back to hold the furthest body within the narrower side of the screen.
  private framingDistance(): number {
    const { stars, planet, fate } = this.round.world;
    const seen = fate ? stars : [...stars, planet];
    const reach = Math.max(...seen.map(({ position }) => position.length()));
    const narrow = Math.min(1, this.camera.aspect);
    const halfView = Math.tan((this.camera.fov * Math.PI) / 360) * narrow;
    const { margin, base, min, max } = FRAMING;
    // A star on its way out is let go of rather than shrinking everything else.
    return Math.min(max / narrow, Math.max(min, (reach * margin) / halfView + base));
  }

  // The points the camera can follow, in the order of the labels.
  private focusPoints(): Vector3[] {
    return [...this.round.world.stars.map(({ position }) => position), this.focus];
  }

  private step(): void {
    this.round.step();
    const { world } = this.round;
    world.stars.forEach(({ position }, i) => this.visuals[i]?.trail.push(position));
    if (world.hasPlanet) this.planetTrail.push(world.planet.position);
    // Left where it is once the planet is gone, so its end stays in the middle of the view.
    if (world.fate === null || world.fate === 'ejected') {
      planetFocus(world.planet.position, world.stars, this.focus);
    }
  }

  // A fleet that has made it starts the film. The world stands still until it ends.
  private watchForDeparture(): void {
    const { world, civilization } = this.round;
    if (civilization.outcome?.kind !== 'departed' || this.departure.started) return;
    this.cameraFollow.reset();
    this.autoFrame = false;
    this.controls.enabled = false;
    this.controls.enablePan = true;
    this.departure.start(
      world.planet.position,
      world.stars.map(({ position }) => position),
      this.framingDistance(),
      this.camera,
    );
  }

  private updatePlanet(seconds: number): void {
    const { world, civilization } = this.round;
    const light = this.round.light();
    // Judged against a comfortable day, and softened so a dim sun still shows.
    const comfortable = this.round.comfort;
    const suns = world.stars.map(({ position }, i) => ({
      position,
      // The paler surface colour, since pure glow would paint the ground like lava.
      color: this.stars[i]!.surface.cell,
      strength: Math.min(1.4, Math.sqrt(light[i]! / comfortable)),
    }));
    velocityOf(world.planet, this.velocity);
    this.planet.update(
      {
        position: world.planet.position,
        velocity: this.velocity,
        suns,
        outcome: civilization.outcome,
        pixelRadius: this.pixelRadius(PLANET_INDEX, world.planet.position),
      },
      seconds,
      (seconds / STEP_INTERVAL) * TIME_STEP,
    );
  }

  private readonly animate = (timestamp: number): void => {
    this.frame = requestAnimationFrame(this.animate);

    let steps = this.clock.advance(timestamp) * this.speed;
    if (this.paused || this.held || this.filming) {
      this.clock.discard();
      steps = 0;
    }
    for (let i = 0; i < steps; i++) {
      this.step();
      this.watchForDeparture();
      if (this.filming) {
        steps = i + 1;
        break;
      }
    }
    const seconds = steps * STEP_INTERVAL;

    const elapsed = this.lastFrameTime === null ? 0 : (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    const frameSeconds = this.paused ? 0 : Math.min(elapsed, MAX_FRAME_SECONDS);
    if (this.filming) {
      this.film(frameSeconds);
    } else {
      this.moveCamera(timestamp, elapsed);
    }
    if (!this.paused && !this.reducedMotion.matches) {
      this.starSeconds += Math.min(elapsed, MAX_FRAME_SECONDS);
    }
    this.round.world.stars.forEach(({ position }, i) => {
      const star = this.visuals[i]?.star;
      star?.group.position.copy(position);
      star?.update(this.starSeconds, this.pixelRadius(i, position));
    });
    this.updatePlanet(seconds);
    this.renderer.render(this.scene, this.camera);
    this.pointer.update();
    this.onFrame(timestamp, frameSeconds);
  };

  private film(seconds: number): void {
    const still = this.reducedMotion.matches;
    const look = this.departure.update(seconds, this.camera, this.viewHeight, still);
    if (!look) return;
    this.controls.target.copy(look);
    this.controls.enabled = true;
  }

  private moveCamera(timestamp: number, elapsed: number): void {
    this.controls.autoRotate =
      !this.reducedMotion.matches &&
      !this.interacting &&
      timestamp - this.lastInteraction > IDLE_BEFORE_ROTATE_MS;
    if (this.autoFrame && !this.cameraFollow.isFollowing) {
      const distance = this.camera.position.distanceTo(this.controls.target);
      const ease = 1 - Math.exp(-FRAMING.rate * Math.min(elapsed, MAX_FRAME_SECONDS));
      const next = distance + (this.framingDistance() - distance) * ease;
      this.camera.position.sub(this.controls.target).setLength(next).add(this.controls.target);
    }
    this.cameraFollow.update(
      this.camera,
      this.controls.target,
      this.focusPoints(),
      elapsed,
      this.reducedMotion.matches,
    );
    this.controls.update(elapsed);
  }

  private readonly onControlStart = (): void => {
    this.interacting = true;
    this.cameraFollow.releaseZoom();
    this.distanceAtStart = this.camera.position.distanceTo(this.controls.target);
  };

  // The same clock as animation frame timestamps.
  private readonly onControlEnd = (): void => {
    this.interacting = false;
    this.lastInteraction = performance.now();
    // A changed zoom is the viewer's choice, so leave it alone until the next universe.
    const distance = this.camera.position.distanceTo(this.controls.target);
    if (Math.abs(distance - this.distanceAtStart) > 0.001) this.autoFrame = false;
  };

  private readonly resize = (): void => {
    const { innerWidth: width, innerHeight: height } = window;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.viewHeight = height;
    const ratio = this.renderer.getPixelRatio();
    this.renderer.getDrawingBufferSize(this.trailViewport.resolution.value);
    this.trailViewport.pixelRatio.value = ratio;
    this.background.setPixelRatio(ratio);
  };
}
