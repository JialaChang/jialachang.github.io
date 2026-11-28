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

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vDirection = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// Everything is sampled by direction, so no seam shows. Colours are linear light, where very
// small values are still plainly visible.
const NOISE = /* glsl */ `
  varying vec3 vDirection;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
          mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
          mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }

  float fbm(vec3 p) {
    float sum = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 6; i++) {
      sum += amplitude * noise(p);
      p *= 2.07;
      amplitude *= 0.5;
    }
    return sum;
  }
`;

// Thin branching lanes, from the creases of the noise.
const LANES = /* glsl */ `
  float lanes(vec3 p) {
    return 1.0 - abs(2.0 * fbm(p) - 1.0);
  }
`;

// The milky way and the near black behind it.
const BAND_SHADER = /* glsl */ `
  uniform vec3 normalOfPlane;
  uniform vec3 centre;
  ${NOISE}
  ${LANES}

  vec3 milkyWay(vec3 d) {
    float core = exp(-pow(distance(d, centre) / 0.55, 2.0));
    // The band wanders and swells toward the centre.
    float height = dot(d, normalOfPlane) + 0.12 * (fbm(d * 2.6) - 0.5);
    float band = exp(-pow(height / (0.15 + 0.1 * core), 2.0));
    float clouds = smoothstep(0.32, 0.78, fbm(d * 6.0));
    float rift = exp(-pow(height / (0.06 + 0.03 * core), 2.0));
    float dust = smoothstep(0.42, 0.68, fbm(d * 8.0 + 11.0)) * rift +
      0.7 * smoothstep(0.78, 0.97, lanes(d * 13.0 + 5.0)) * band;
    // Countless stars too faint to draw one by one.
    float grain = pow(noise(d * 460.0), 7.0) + 0.5 * pow(noise(d * 230.0 + 9.0), 6.0);
    vec3 tone = mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.74, 0.48), smoothstep(0.05, 0.8, core));
    float light = 0.0007 + 0.0042 * clouds + 0.03 * grain * (0.3 + clouds);
    return tone * band * light * (1.0 + 1.9 * core) * (1.0 - 0.9 * min(dust, 1.0));
  }

  void main() {
    vec3 d = normalize(vDirection);
    gl_FragColor = vec4(vec3(0.0002, 0.00025, 0.0004) + milkyWay(d), 1.0);
  }
`;

// Faint gas: ragged clouds drawn out into filaments and cut by dark dust.
const NEBULA_SHADER = /* glsl */ `
  uniform vec3 at;
  uniform vec3 tint;
  uniform float radius;
  uniform float seed;
  ${NOISE}
  ${LANES}

  vec3 nebula(vec3 d) {
    float reach = distance(d, at) / radius;
    if (reach > ${NEBULA_REACH.toFixed(1)}) return vec3(0.0);
    vec3 p = d + seed;
    float ragged = reach + 1.4 * (fbm(p * 4.0) - 0.5);
    float body = exp(-ragged * ragged * 1.8) * (1.0 - smoothstep(1.3, ${NEBULA_REACH.toFixed(1)}, reach));
    vec3 warp = vec3(fbm(p * 6.0), fbm(p * 6.0 + 5.2), fbm(p * 6.0 + 9.7)) - 0.5;
    float cloud = smoothstep(0.34, 0.82, fbm(p * 8.0 + warp * 3.0));
    float wisp = pow(lanes(p * 7.0 + warp * 2.5), 7.0);
    float dust = smoothstep(0.48, 0.72, fbm(p * 13.0 + 3.0));
    vec3 hue = mix(tint, vec3(0.8, 0.84, 0.95), 0.5 * wisp * cloud);
    float light = 0.017 * cloud + 0.03 * wisp * (0.3 + cloud);
    return hue * body * light * (1.0 - 0.75 * dust);
  }

  void main() {
    gl_FragColor = vec4(nebula(normalize(vDirection)), 1.0);
  }
`;

const GALAXY_SHADER = /* glsl */ `
  uniform vec3 at;
  uniform vec4 shape;
  uniform float spiral;
  ${NOISE}

  vec3 galaxy(vec3 d) {
    vec3 side = normalize(cross(at, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(side, at);
    vec2 sky = vec2(dot(d, side), dot(d, up));
    float c = cos(shape.z);
    float s = sin(shape.z);
    vec2 disc = mat2(c, -s, s, c) * sky;
    disc.y /= shape.y;
    float r = length(disc) / shape.x;
    if (r > ${GALAXY_REACH.toFixed(1)}) return vec3(0.0);

    // Two arms winding logarithmically out from the core.
    float winding = atan(disc.y, disc.x) * 2.0 - log(r + 0.04) * 7.0;
    float arms = mix(0.45, pow(0.5 + 0.5 * cos(winding), 2.0), spiral);
    float clumps = fbm(d * 260.0);
    float outer = exp(-r * 3.2) * (0.2 + 1.1 * arms * (0.35 + clumps)) *
      (1.0 - smoothstep(1.0, ${GALAXY_REACH.toFixed(1)}, r));
    float core = exp(-r * r * 38.0);
    vec3 light = vec3(0.5, 0.65, 1.0) * outer * 0.17 + vec3(1.0, 0.86, 0.64) * core * 0.42;
    return light * shape.w;
  }

  void main() {
    gl_FragColor = vec4(galaxy(normalize(vDirection)), 1.0);
  }
`;

// A flat card facing the viewer, just wide enough to hold everything within `reach` of a
// direction, measured as straight-line distance on the unit sphere.
function createPatch(
  geometry: PlaneGeometry,
  direction: Vector3,
  reach: number,
  fragmentShader: string,
  uniforms: Record<string, IUniform>,
): Mesh<PlaneGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    uniforms: { at: { value: direction }, ...uniforms },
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
    createPatch(card, unit(direction), radius * NEBULA_REACH, NEBULA_SHADER, {
      tint: { value: new Vector3(...tint) },
      radius: { value: radius },
      seed: { value: i * 3.7 },
    }),
  );
  const galaxies = [...NEAR_GALAXIES, ...createFieldGalaxies()].map(({ direction, shape, arms }) =>
    createPatch(card, unit(direction), shape[0] * GALAXY_REACH, GALAXY_SHADER, {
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
