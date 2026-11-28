import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three';
import { createRandom, type Random } from '@/math/random';
import { GALACTIC_NORMAL } from './galaxy';

const SCATTERED_STARS = 9000;
// Crowded toward the galactic plane.
const BAND_STARS = 11000;
// Half thickness of that crowd, as a fraction of the sky's radius.
const BAND_SPREAD = 0.16;
const RADIUS = 800;
// Most stars are near white; the rest lean cool or warm.
const TINTS: [number, number, number][] = [
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
  [0.8, 0.87, 1],
  [1, 0.9, 0.78],
];

const VERTEX_SHADER = /* glsl */ `
  uniform float pixelRatio;
  attribute float size;
  attribute vec3 tint;
  varying vec3 vTint;
  void main() {
    vTint = tint;
    gl_PointSize = size * pixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vTint;
  void main() {
    float distance = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vTint, 1.0 - smoothstep(0.2, 1.0, distance));
  }
`;

// A normally distributed value with unit deviation.
const gaussian = (random: Random) =>
  Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

function randomDirection(random: Random, target: Vector3): Vector3 {
  const height = random() * 2 - 1;
  const angle = random() * Math.PI * 2;
  const ring = Math.sqrt(1 - height * height);
  return target.set(ring * Math.cos(angle), height, ring * Math.sin(angle));
}

export function createBackgroundStars() {
  const random = createRandom(1207);
  const direction = new Vector3();
  const positions: number[] = [];
  const tints: number[] = [];
  const sizes: number[] = [];

  for (let i = 0; i < SCATTERED_STARS + BAND_STARS; i++) {
    randomDirection(random, direction);
    if (i >= SCATTERED_STARS) {
      // Pulled onto the plane, then lifted off it a little.
      direction.addScaledVector(GALACTIC_NORMAL, -direction.dot(GALACTIC_NORMAL)).normalize();
      direction.addScaledVector(GALACTIC_NORMAL, gaussian(random) * BAND_SPREAD).normalize();
    }
    positions.push(...direction.multiplyScalar(RADIUS).toArray());

    // High powers make faint, small stars vastly outnumber the bright ones.
    const brightness = 0.1 + 0.78 * random() ** 3;
    const [r, g, b] = TINTS[Math.floor(random() * TINTS.length)]!;
    tints.push(r * brightness, g * brightness, b * brightness);
    sizes.push(1.1 + 1.9 * random() ** 11);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('tint', new Float32BufferAttribute(tints, 3));
  geometry.setAttribute('size', new Float32BufferAttribute(sizes, 1));

  const pixelRatio = { value: 1 };
  const material = new ShaderMaterial({
    uniforms: { pixelRatio },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  // Behind everything else that is blended.
  points.renderOrder = -1;

  return {
    points,
    setPixelRatio(ratio: number): void {
      pixelRatio.value = ratio;
    },
    dispose(): void {
      geometry.dispose();
      material.dispose();
    },
  };
}
