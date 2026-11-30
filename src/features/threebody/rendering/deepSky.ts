import {
  AdditiveBlending,
  BackSide,
  CubeCamera,
  HalfFloatType,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
  WebGLCubeRenderTarget,
  type IUniform,
  type WebGLRenderer,
} from 'three';
import { createRandom } from '@/math/random';
import { GALACTIC_NORMAL } from './galaxy';
import VERTEX_SHADER from './shaders/sky.vert.glsl?raw';
import SKY_NOISE from './shaders/skyNoise.glsl?raw';
import VALUE_NOISE from './shaders/valueNoise.glsl?raw';
import LANES from './shaders/skyLanes.glsl?raw';
import MILKY_WAY from './shaders/milkyWay.frag.glsl?raw';
import NEBULA from './shaders/nebula.frag.glsl?raw';
import GALAXY from './shaders/galaxy.frag.glsl?raw';

// Fine enough for the arms of a distant galaxy to show.
const FACE_SIZE = 1024;

// How far from its middle each object draws anything, in multiples of its radius.
const NEBULA_REACH = 1.8;
const GALAXY_REACH = 1.6;

// Toward the middle of our galaxy, where the band swells and warms. Kept to one side of the
// opening view.
const GALACTIC_CENTRE = new Vector3(0.8, -0.3, -0.52).projectOnPlane(GALACTIC_NORMAL).normalize();

interface Galaxy {
  direction: [number, number, number];
  // Radius in radians, flattening, tilt and brightness.
  shape: [number, number, number, number];
  // 1 for a spiral, 0 for a smooth ellipse.
  arms: number;
}

// The larger galaxies, placed by hand.
const NEAR_GALAXIES: Galaxy[] = [
  { direction: [0.62, 0.34, -0.71], shape: [0.065, 0.36, 0.6, 0.6], arms: 1 },
  { direction: [-0.74, -0.26, -0.62], shape: [0.04, 0.55, -0.9, 0.45], arms: 1 },
  { direction: [-0.52, 0.06, -0.85], shape: [0.022, 0.5, 0.9, 0.45], arms: 0 },
  { direction: [0.48, -0.4, -0.78], shape: [0.034, 0.28, -0.4, 0.45], arms: 1 },
  { direction: [-0.9, 0.35, 0.26], shape: [0.028, 0.25, 1.1, 0.4], arms: 1 },
  { direction: [0.1, 0.22, 0.97], shape: [0.055, 0.5, -1.4, 0.5], arms: 1 },
];

const FIELD_GALAXIES = 20;
// Turning by this between neighbours spreads points evenly over a sphere.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// Small faint galaxies spread over the whole sky, so that no direction is quite empty.
function createFieldGalaxies(): Galaxy[] {
  const random = createRandom(86);
  return Array.from({ length: FIELD_GALAXIES }, (_, i) => {
    // Short of the poles, where the shader cannot tell which way is up.
    const height = (1 - (2 * (i + 0.5)) / FIELD_GALAXIES) * 0.92;
    const angle = i * GOLDEN_ANGLE + random();
    const ring = Math.sqrt(1 - height * height);
    return {
      direction: [ring * Math.cos(angle), height, ring * Math.sin(angle)],
      shape: [
        0.009 + 0.018 * random(),
        0.2 + 0.7 * random(),
        random() * Math.PI,
        0.25 + 0.25 * random(),
      ],
      arms: random() < 0.5 ? 1 : 0,
    };
  });
}

interface Nebula {
  direction: [number, number, number];
  radius: number;
  // Linear RGB.
  tint: [number, number, number];
}

const BLUE: Nebula['tint'] = [0.3, 0.48, 1];
const ROSE: Nebula['tint'] = [0.95, 0.34, 0.46];
const TEAL: Nebula['tint'] = [0.26, 0.74, 0.78];
const VIOLET: Nebula['tint'] = [0.6, 0.38, 0.95];
const AMBER: Nebula['tint'] = [0.95, 0.6, 0.34];

// The first three fill the corners of the opening view; the rest surround the system.
const NEBULAE: Nebula[] = [
  { direction: [-0.62, -0.38, -0.69], radius: 0.34, tint: BLUE },
  { direction: [0.76, 0.42, -0.5], radius: 0.24, tint: ROSE },
  { direction: [0.16, -0.5, -0.85], radius: 0.2, tint: VIOLET },
  { direction: [-0.5, 0.55, 0.67], radius: 0.32, tint: TEAL },
  { direction: [0.8, 0.15, 0.58], radius: 0.28, tint: VIOLET },
  { direction: [-0.95, -0.1, 0.3], radius: 0.3, tint: ROSE },
  { direction: [0.05, -0.85, 0.52], radius: 0.36, tint: BLUE },
  { direction: [-0.1, 0.9, -0.42], radius: 0.34, tint: AMBER },
  { direction: [0.55, -0.7, 0.45], radius: 0.22, tint: TEAL },
  { direction: [-0.2, -0.05, 0.98], radius: 0.2, tint: BLUE },
];

const unit = ([x, y, z]: [number, number, number]) => new Vector3(x, y, z).normalize();

// The shared noise goes in front of each kind's own shader.
const NOISE = [VALUE_NOISE, SKY_NOISE].join('\n');
const BAND_SHADER = [NOISE, LANES, MILKY_WAY].join('\n');
const NEBULA_SHADER = [NOISE, LANES, NEBULA].join('\n');
const GALAXY_SHADER = [NOISE, GALAXY].join('\n');

// A flat card facing the viewer, just wide enough to hold everything within `reach` of a
// direction, measured as straight-line distance on the unit sphere.
function createPatch(
  geometry: PlaneGeometry,
  direction: Vector3,
  reach: number,
  fragmentShader: string,
  // How far the shader draws, in multiples of the object's size: its `REACH`.
  reachScale: number,
  uniforms: Record<string, IUniform>,
): Mesh<PlaneGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    uniforms: { at: { value: direction }, ...uniforms },
    defines: { REACH: reachScale.toFixed(1) },
    vertexShader: VERTEX_SHADER,
    fragmentShader,
    transparent: true,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.position.copy(direction);
  mesh.lookAt(0, 0, 0);
  const angle = 2 * Math.asin(Math.min(1, reach / 2));
  mesh.scale.setScalar(2.1 * Math.tan(angle));
  return mesh;
}

// The far sky never moves, so it is painted into a cube map once and reused every frame.
// Each kind of object has its own small shader, which compiles far faster than one large one.
export function createDeepSky(renderer: WebGLRenderer) {
  // Half floats keep such dark gradients from banding.
  const target = new WebGLCubeRenderTarget(FACE_SIZE, { type: HalfFloatType });
  const dome = new SphereGeometry(2, 64, 32);
  const card = new PlaneGeometry(1, 1);
  const band = new Mesh(
    dome,
    new ShaderMaterial({
      uniforms: {
        normalOfPlane: { value: GALACTIC_NORMAL },
        centre: { value: GALACTIC_CENTRE },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: BAND_SHADER,
      side: BackSide,
    }),
  );
  const nebulae = NEBULAE.map(({ direction, radius, tint }, i) =>
    createPatch(card, unit(direction), radius * NEBULA_REACH, NEBULA_SHADER, NEBULA_REACH, {
      tint: { value: new Vector3(...tint) },
      radius: { value: radius },
      seed: { value: i * 3.7 },
    }),
  );
  const galaxies = [...NEAR_GALAXIES, ...createFieldGalaxies()].map(({ direction, shape, arms }) =>
    createPatch(card, unit(direction), shape[0] * GALAXY_REACH, GALAXY_SHADER, GALAXY_REACH, {
      shape: { value: new Vector4(...shape) },
      spiral: { value: arms },
    }),
  );

  const meshes = [band, ...nebulae, ...galaxies];
  const sky = new Scene().add(...meshes);
  new CubeCamera(0.1, 10, target).update(renderer, sky);
  meshes.forEach(({ material }) => material.dispose());
  dome.dispose();
  card.dispose();

  return {
    texture: target.texture,
    dispose(): void {
      target.dispose();
    },
  };
}
