import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  ConeGeometry,
  Group,
  Matrix4,
  Mesh,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smoothstep } from '@/math/noise';
import type { DeparturePath } from './departurePath';
import { Trail, type TrailViewport } from './Trail';

const SHIPS = 9;
const LENGTH = 0.0075;
// Between one rank of the wedge and the next, back and out.
const RANK = { back: 0.011, out: 0.0085 };
// The wedge opens out over the first seconds.
const FORM_SECONDS = 4;
const GLOW_SIZE = 0.006;
// Even far away an engine stays a speck, until it fades out.
const GLOW_MIN_PIXELS = 5;
const FADE = { from: 9.5, to: 11 };
const TRAIL_POINTS = 36;
const TRAIL_COLOR = 0x8fc8ff;

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Grey hulls, lit from one side by the nearest sun.
const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 sun;
  varying vec3 vNormal;
  void main() {
    float lit = max(dot(normalize(vNormal), sun), 0.0);
    vec3 hull = vec3(0.1, 0.12, 0.16) + vec3(0.78, 0.74, 0.68) * lit;
    gl_FragColor = vec4(hull, 1.0);
  }
`;

// A long slender hull with two swept wings and a fin, nose along +Z.
function createHull(): BufferGeometry {
  const body = new ConeGeometry(LENGTH * 0.11, LENGTH, 8).rotateX(Math.PI / 2);
  const wing = (turn: number) =>
    new ConeGeometry(LENGTH * 0.2, LENGTH * 0.55, 4)
      .rotateX(Math.PI / 2)
      .scale(1, 0.12, 1)
      .translate(LENGTH * 0.17, 0, -LENGTH * 0.22)
      .applyMatrix4(new Matrix4().makeRotationZ(turn));
  const parts = [body, wing(0), wing(Math.PI), wing(Math.PI / 2)];
  const hull = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return hull;
}

function createGlowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas context is unavailable');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgb(240 250 255)');
  gradient.addColorStop(0.25, 'rgb(130 195 255 / 0.65)');
  gradient.addColorStop(1, 'rgb(70 130 255 / 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

interface Ship {
  group: Group;
  glow: Sprite;
  trail: Trail;
}

// A small wedge of ships, built in code so nothing has to be downloaded.
export class Fleet {
  readonly group = new Group();
  private readonly sun = { value: new Vector3(0, 1, 0) };
  private readonly hull = createHull();
  private readonly hullMaterial = new ShaderMaterial({
    uniforms: { sun: this.sun },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });
  private readonly glowTexture = createGlowTexture();
  private readonly glowMaterial = new SpriteMaterial({
    map: this.glowTexture,
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  private readonly ships: Ship[];
  private readonly forward = new Vector3();
  private readonly right = new Vector3();
  private readonly above = new Vector3();
  private readonly ahead = new Vector3();
  private readonly tail = new Vector3();

  constructor(viewport: TrailViewport) {
    this.ships = Array.from({ length: SHIPS }, () => {
      const group = new Group();
      const glow = new Sprite(this.glowMaterial);
      glow.position.z = -LENGTH * 0.6;
      group.add(new Mesh(this.hull, this.hullMaterial), glow);
      const trail = new Trail(TRAIL_COLOR, TRAIL_POINTS, viewport);
      this.group.add(group, trail.mesh);
      return { group, glow, trail };
    });
    this.group.visible = false;
  }

  launch(sunDirection: Vector3): void {
    this.sun.value.copy(sunDirection).normalize();
    this.ships.forEach(({ trail }) => trail.clear());
    this.group.visible = true;
  }

  // `pixelsPerUnit` is the apparent size, in pixels, of a unit length one unit from the eye.
  update(path: DeparturePath, time: number, eye: Vector3, pixelsPerUnit: number): void {
    path.frame(time, this.forward, this.right, this.above);
    const spread = 0.25 + 0.75 * smoothstep(0, FORM_SECONDS, time);
    const fade = 1 - smoothstep(FADE.from, FADE.to, time);
    this.glowMaterial.opacity = fade;
    const launched = smoothstep(0, 0.8, time);

    this.ships.forEach(({ group, glow, trail }, i) => {
      // The leader, then alternately one either side, a rank further back each pair.
      const rank = Math.ceil(i / 2);
      const side = i % 2 ? 1 : -1;
      path
        .leader(time, group.position)
        .addScaledVector(this.forward, -rank * RANK.back * spread)
        .addScaledVector(this.right, side * rank * RANK.out * spread)
        .addScaledVector(this.above, (rank % 2) * 0.003 * spread);
      group.up.copy(this.above);
      group.lookAt(this.ahead.copy(group.position).add(this.forward));
      group.scale.setScalar(launched);
      group.visible = fade > 0;

      const distance = eye.distanceTo(group.position);
      const least = (GLOW_MIN_PIXELS * distance) / pixelsPerUnit;
      glow.scale.setScalar(Math.max(GLOW_SIZE, least));
      trail.push(this.tail.copy(group.position).addScaledVector(this.forward, -LENGTH * 0.6));
      trail.mesh.visible = fade > 0.5;
    });
  }

  clear(): void {
    this.group.visible = false;
  }

  dispose(): void {
    this.hull.dispose();
    this.hullMaterial.dispose();
    this.glowMaterial.dispose();
    this.glowTexture.dispose();
    this.ships.forEach(({ trail }) => trail.dispose());
  }
}
