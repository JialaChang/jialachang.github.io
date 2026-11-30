import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { smoothstep } from '@/math/noise';
import type { Outcome } from '../story/civilization';
import { Debris } from './Debris';
import PLANET_FRAGMENT from './shaders/planet.frag.glsl?raw';
import PLANET_VERTEX from './shaders/planet.vert.glsl?raw';

export const PLANET_RADIUS = 0.022;
// Apparent radius, in pixels, over which the marker of a distant planet gives way to its body.
const MARKER_FADE = { from: 3, to: 10 };
const MARKER_PIXELS = 9;
const SWALLOW_SECONDS = 0.7;
// A planet cast out dims as it leaves the light.
const EXILE_SECONDS = 6;

export interface Sunlight {
  position: Vector3;
  // sRGB channels from 0 to 255.
  color: readonly number[];
  // Light received, relative to a comfortable day.
  strength: number;
}

export interface PlanetState {
  position: Vector3;
  velocity: Vector3;
  suns: readonly Sunlight[];
  outcome: Outcome | null;
  pixelRadius: number;
}

function createMarkerTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas context is unavailable');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgb(214 234 255)');
  gradient.addColorStop(0.2, 'rgb(120 180 255 / 0.8)');
  gradient.addColorStop(1, 'rgb(90 150 255 / 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

export class Planet {
  readonly group = new Group();
  readonly debris = new Debris();
  // False once nothing is left to look at or follow.
  present = true;
  private readonly uniforms = {
    sunPositions: { value: [new Vector3(), new Vector3(), new Vector3()] },
    sunColors: { value: [new Color(), new Color(), new Color()] },
    sunStrengths: { value: [0, 0, 0] },
    ember: { value: 0 },
  };
  private readonly body = new Mesh(
    new SphereGeometry(PLANET_RADIUS, 48, 32),
    new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: PLANET_VERTEX,
      fragmentShader: PLANET_FRAGMENT,
    }),
  );
  private readonly markerTexture = createMarkerTexture();
  private readonly marker = new Sprite(
    new SpriteMaterial({
      map: this.markerTexture,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  private ending: Outcome | null = null;
  private since = 0;

  constructor() {
    this.group.add(this.body, this.marker);
  }

  reset(): void {
    this.ending = null;
    this.since = 0;
    this.present = true;
    this.uniforms.ember.value = 0;
    this.body.visible = true;
    this.body.scale.setScalar(1);
    this.debris.clear();
  }

  // `seconds` of story time have passed since the last call, `units` of simulation time.
  update(state: PlanetState, seconds: number, units: number): void {
    this.group.position.copy(state.position);
    state.suns.forEach(({ position, color, strength }, i) => {
      this.uniforms.sunPositions.value[i]?.copy(position);
      this.uniforms.sunColors.value[i]?.setRGB(
        color[0]! / 255,
        color[1]! / 255,
        color[2]! / 255,
        LinearSRGBColorSpace,
      );
      this.uniforms.sunStrengths.value[i] = strength;
    });

    if (state.outcome && !this.ending) this.end(state.outcome, state);
    if (this.ending) this.since += seconds;
    const fade = this.fade();
    this.debris.update(seconds, units);

    const near = smoothstep(MARKER_FADE.from, MARKER_FADE.to, state.pixelRadius);
    this.marker.material.opacity = (1 - near) * 0.9 * fade;
    const reach = (PLANET_RADIUS * MARKER_PIXELS) / Math.max(state.pixelRadius, 0.001);
    this.marker.scale.setScalar(Math.max(PLANET_RADIUS * 3, reach * 2));
  }

  dispose(): void {
    this.body.geometry.dispose();
    this.body.material.dispose();
    this.marker.material.dispose();
    this.markerTexture.dispose();
    this.debris.dispose();
  }

  private end(outcome: Outcome, { position, velocity }: PlanetState): void {
    this.ending = outcome;
    // A departing fleet is filmed by the scene; the planet itself carries on.
    if (outcome.kind === 'destroyed' && outcome.cause === 'torn') {
      this.body.visible = false;
      this.present = false;
      this.debris.start(
        { count: 260, color: 0xffb27a, size: 2, lifetime: 6, speed: [0.02, 0.3] },
        position,
        velocity.clone().multiplyScalar(0.25),
      );
    } else if (outcome.kind === 'destroyed' && outcome.cause === 'swallowed') {
      this.debris.start(
        { count: 90, color: 0xffd9a0, size: 2, lifetime: 2.5, speed: [0.1, 0.5] },
        position,
        new Vector3(),
      );
    }
  }

  // How much of the planet can still be seen, from 1 down to 0.
  private fade(): number {
    if (this.ending?.kind !== 'destroyed') return 1;
    switch (this.ending.cause) {
      case 'torn':
        return 0;
      case 'swallowed': {
        const left = Math.max(0, 1 - this.since / SWALLOW_SECONDS);
        this.body.scale.setScalar(left);
        this.present = left > 0;
        this.body.visible = this.present;
        return left;
      }
      case 'burned':
        this.uniforms.ember.value = Math.min(1, this.since);
        return 1;
      case 'ejected':
        return Math.max(0.25, 1 - this.since / EXILE_SECONDS);
      case 'faded':
        return 1;
    }
  }
}
