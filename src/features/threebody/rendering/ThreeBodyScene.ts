import { PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { StarMeta } from '../data/stars';
import {
  STEP_INTERVAL,
  computeAccelerations,
  createBody,
  integrate,
  recenterOnMass,
  resetBody,
  velocityOf,
  type Body,
  type BodyState,
} from '../simulation/physics';
import { FixedStepClock } from '../simulation/FixedStepClock';
import { createBackgroundStars } from './backgroundStars';
import { CameraFollow } from './CameraFollow';
import { createDeepSky } from './deepSky';
import { pickStar } from './pickStar';
import { STAR_RADIUS, Star } from './Star';
import { StarPointer } from './StarPointer';
import { Trail, type TrailViewport } from './Trail';

export const DEFAULT_TRAIL_SECONDS = 15;
const CAMERA_DISTANCE = 3;
const CAMERA_RANGE = { min: 0.3, max: 80 };
// Sharper screens gain little from more pixels and pay for every one of them.
const MAX_PIXEL_RATIO = 1.5;
// A long stall must not make the star surfaces leap ahead.
const MAX_FRAME_SECONDS = 0.1;
// Keeps extreme masses typed into the form from hiding or filling the view.
const STAR_SCALE_RANGE = { min: 0.5, max: 2.5 };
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
  private readonly bodies: Body[];
  private readonly visuals: StarVisual[];
  private maxTrailPoints = DEFAULT_TRAIL_SECONDS / STEP_INTERVAL;
  private frame: number | null = null;
  private readonly clock = new FixedStepClock();

  constructor(
    host: HTMLElement,
    stars: StarMeta[],
    states: BodyState[],
    private readonly onFrame: (timestamp: number) => void,
    onPickStar: (index: number) => void,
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
      (x, y) => pickStar(this.projectStars(), x, y),
      onPickStar,
    );

    this.bodies = states.map(createBody);
    this.visuals = stars.map((meta, i) => this.createVisual(meta, i));
    this.scene.background = this.deepSky.texture;
    this.scene.add(this.background.points);
    this.resizeStars();

    recenterOnMass(this.bodies);
    this.resize();
  }

  start(): void {
    window.addEventListener('resize', this.resize);
    this.frame = requestAnimationFrame(this.animate);
  }

  reset(states: BodyState[]): void {
    this.bodies.forEach((body, i) => {
      const state = states[i];
      if (state) resetBody(body, state);
    });
    this.visuals.forEach(({ trail }) => trail.clear());
    this.resizeStars();
    recenterOnMass(this.bodies);
    this.clock.discard();
    this.cameraFollow.reset();
    this.controls.enablePan = true;
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(0, 0, CAMERA_DISTANCE);
  }

  // Centres the view on a star, or on the whole system again when given null.
  follow(index: number | null): void {
    this.cameraFollow.follow(index, this.camera, this.controls.target);
    // Panning would only be undone on the next frame.
    this.controls.enablePan = !this.cameraFollow.isFollowing;
  }

  // Current positions paired with the velocities the run was started with.
  snapshot(): BodyState[] {
    return this.bodies.map(({ mass, position, initialVelocity }) => ({
      mass,
      pos: position.toArray(),
      vel: initialVelocity.toArray(),
    }));
  }

  readMotion(): { position: Vector3; velocity: Vector3 }[] {
    return this.bodies.map((body) => ({
      position: body.position.clone(),
      velocity: velocityOf(body, new Vector3()),
    }));
  }

  // Valid after a frame has rendered, which is when onFrame runs.
  projectStars(): ScreenPoint[] {
    const { clientWidth: width, clientHeight: height } = this.renderer.domElement;
    return this.bodies.map(({ position }, i) => {
      const radius = this.pixelRadius(i, position);
      const { x, y, z } = this.projected.copy(position).project(this.camera);
      return {
        x: ((x + 1) / 2) * width,
        y: ((1 - y) / 2) * height,
        radius,
        distance: this.camera.position.distanceTo(position),
        visible: z < 1,
      };
    });
  }

  setTrailSeconds(seconds: number): void {
    this.maxTrailPoints = seconds / STEP_INTERVAL;
    this.visuals.forEach(({ trail }) => trail.resize(this.maxTrailPoints));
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

  // How large a star looks from where the camera is.
  private pixelRadius(index: number, position: Vector3): number {
    const size = STAR_RADIUS * (this.visuals[index]?.star.group.scale.x ?? 1);
    const pixelsPerUnit = (this.viewHeight / 2) * this.camera.projectionMatrix.elements[5]!;
    return (size * pixelsPerUnit) / this.camera.position.distanceTo(position);
  }

  // Size follows the cube root of mass, as for a body of constant density.
  private resizeStars(): void {
    this.bodies.forEach(({ mass }, i) => {
      const visual = this.visuals[i];
      if (!visual) return;
      const { min, max } = STAR_SCALE_RANGE;
      const scale = Math.min(max, Math.max(min, Math.cbrt(mass)));
      visual.star.group.scale.setScalar(scale);
    });
  }

  private step(): void {
    computeAccelerations(this.bodies);
    this.bodies.forEach((body, i) => {
      integrate(body);
      this.visuals[i]?.trail.push(body.position);
    });
    recenterOnMass(this.bodies);
  }

  private readonly animate = (timestamp: number): void => {
    this.frame = requestAnimationFrame(this.animate);

    const steps = this.clock.advance(timestamp);
    if (this.paused) {
      this.clock.discard();
    } else {
      for (let i = 0; i < steps; i++) this.step();
    }

    this.controls.autoRotate =
      !this.reducedMotion.matches &&
      !this.interacting &&
      timestamp - this.lastInteraction > IDLE_BEFORE_ROTATE_MS;
    const elapsed = this.lastFrameTime === null ? 0 : (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    this.cameraFollow.update(
      this.camera,
      this.controls.target,
      this.bodies.map(({ position }) => position),
      elapsed,
      this.reducedMotion.matches,
    );
    this.controls.update(elapsed);
    if (!this.paused && !this.reducedMotion.matches) {
      this.starSeconds += Math.min(elapsed, MAX_FRAME_SECONDS);
    }
    this.bodies.forEach(({ position }, i) => {
      const star = this.visuals[i]?.star;
      star?.group.position.copy(position);
      star?.update(this.starSeconds, this.pixelRadius(i, position));
    });
    this.renderer.render(this.scene, this.camera);
    this.pointer.updateCursor();
    this.onFrame(timestamp);
  };

  private readonly onControlStart = (): void => {
    this.interacting = true;
    this.cameraFollow.releaseZoom();
  };

  // The same clock as animation frame timestamps.
  private readonly onControlEnd = (): void => {
    this.interacting = false;
    this.lastInteraction = performance.now();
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
