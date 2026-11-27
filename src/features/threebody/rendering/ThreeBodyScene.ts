import {
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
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
import { createBackgroundStars } from './backgroundStars';
import { Trail } from './Trail';

export const DEFAULT_TRAIL_SECONDS = 15;
// Caps the catch-up work after the tab has been in the background.
const MAX_FRAME_SECONDS = 0.1;
const CAMERA_DISTANCE = 3;
const BLOOM = { strength: 1.2, radius: 1.2, threshold: 0.1 };

interface StarVisual {
  mesh: Mesh<SphereGeometry, MeshStandardMaterial>;
  trail: Trail;
}

export class ThreeBodyScene {
  paused = false;

  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(75, 1, 0.1, 10000);
  private readonly renderer = new WebGLRenderer({ antialias: true });
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly background = createBackgroundStars();
  private readonly bodies: Body[];
  private readonly visuals: StarVisual[];
  private maxTrailPoints = DEFAULT_TRAIL_SECONDS / STEP_INTERVAL;
  private frame: number | null = null;
  private lastTimestamp: number | null = null;

  constructor(
    host: HTMLElement,
    stars: StarMeta[],
    states: BodyState[],
    private readonly onFrame: (timestamp: number) => void,
  ) {
    const canvas = this.renderer.domElement;
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.display = 'block';
    this.renderer.setPixelRatio(window.devicePixelRatio);
    host.appendChild(canvas);

    this.camera.position.set(0, 0, CAMERA_DISTANCE);
    this.controls = new OrbitControls(this.camera, canvas);

    this.bloomPass = new UnrealBloomPass(
      new Vector2(window.innerWidth, window.innerHeight),
      BLOOM.strength,
      BLOOM.radius,
      BLOOM.threshold,
    );
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloomPass);

    this.bodies = states.map(createBody);
    this.visuals = stars.map(({ color }) => this.createVisual(color));
    this.scene.add(this.background.points);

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
    recenterOnMass(this.bodies);
    this.camera.position.set(0, 0, CAMERA_DISTANCE);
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

  setTrailSeconds(seconds: number): void {
    this.maxTrailPoints = seconds / STEP_INTERVAL;
    this.visuals.forEach(({ trail }) => trail.resize(this.maxTrailPoints));
  }

  dispose(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.resize);

    this.controls.dispose();
    for (const { mesh, trail } of this.visuals) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      trail.dispose();
    }
    this.background.dispose();
    this.bloomPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    // Browsers cap live WebGL contexts, so release it now instead of waiting for GC.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private createVisual(color: number): StarVisual {
    const mesh = new Mesh(
      new SphereGeometry(0.05, 32, 32),
      new MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 2.5,
        transparent: true,
        depthWrite: true,
        alphaTest: 0.9,
      }),
    );
    const trail = new Trail(color, this.maxTrailPoints);
    this.scene.add(mesh, trail.line);
    return { mesh, trail };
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

    this.lastTimestamp ??= timestamp;
    const elapsed = Math.min((timestamp - this.lastTimestamp) / 1000, MAX_FRAME_SECONDS);
    this.lastTimestamp = timestamp;

    if (!this.paused) {
      for (let remaining = elapsed; remaining >= STEP_INTERVAL; remaining -= STEP_INTERVAL) {
        this.step();
      }
    }

    this.bodies.forEach((body, i) => this.visuals[i]?.mesh.position.copy(body.position));
    this.controls.update();
    this.composer.render();
    this.onFrame(timestamp);
  };

  private readonly resize = (): void => {
    const { innerWidth: width, innerHeight: height } = window;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);
  };
}
