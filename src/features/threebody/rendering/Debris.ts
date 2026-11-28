import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Points,
  PointsMaterial,
  Vector3,
} from 'three';
import { createRandom } from '@/math/random';

export interface Burst {
  count: number;
  color: number;
  // Point size in pixels.
  size: number;
  // Seconds of story time before nothing is left.
  lifetime: number;
  // World units per unit of simulation time.
  speed: [number, number];
}

// A cloud of points flying apart: the rubble of a planet.
export class Debris {
  readonly points: Points<BufferGeometry, PointsMaterial>;
  private velocities: Vector3[] = [];
  private positions = new Float32Array(0);
  private lifetime = 1;
  private age = 0;
  private readonly random = createRandom(97);

  constructor() {
    this.points = new Points(
      new BufferGeometry(),
      new PointsMaterial({
        sizeAttenuation: false,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  start({ count, color, size, lifetime, speed }: Burst, from: Vector3, drift: Vector3) {
    this.positions = new Float32Array(count * 3);
    this.velocities = Array.from({ length: count }, () => {
      const direction = new Vector3(
        this.random() - 0.5,
        this.random() - 0.5,
        this.random() - 0.5,
      ).normalize();
      const pace = speed[0] + (speed[1] - speed[0]) * this.random();
      return direction.multiplyScalar(pace).add(drift);
    });
    for (let i = 0; i < count; i++) from.toArray(this.positions, i * 3);

    // A GPU buffer cannot be resized, so the geometry is replaced.
    this.points.geometry.dispose();
    this.points.geometry = new BufferGeometry();
    this.points.geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
    this.points.material.color.setHex(color);
    this.points.material.size = size;
    this.lifetime = lifetime;
    this.age = 0;
    this.points.visible = true;
  }

  // `seconds` of story time, and the same span in simulation time.
  update(seconds: number, units: number): void {
    if (!this.points.visible || seconds <= 0) return;
    this.age += seconds;
    const left = 1 - this.age / this.lifetime;
    if (left <= 0) {
      this.clear();
      return;
    }
    this.velocities.forEach((velocity, i) => {
      this.positions[i * 3]! += velocity.x * units;
      this.positions[i * 3 + 1]! += velocity.y * units;
      this.positions[i * 3 + 2]! += velocity.z * units;
    });
    this.points.geometry.getAttribute('position').needsUpdate = true;
    this.points.material.opacity = Math.min(1, left * 2);
  }

  clear(): void {
    this.points.visible = false;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
